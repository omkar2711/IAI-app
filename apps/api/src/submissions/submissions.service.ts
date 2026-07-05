import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { EvaluationResult } from '@interview-ai/shared-types';
import { PrismaService } from '../prisma/prisma.service';
import { QuestionsService } from '../questions/questions.service';
import { EvaluationService } from '../ai/evaluation.service';
import { CreateSubmissionDto } from './dto/create-submission.dto';

@Injectable()
export class SubmissionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly questionsService: QuestionsService,
    private readonly evaluationService: EvaluationService,
  ) {}

  async create(userId: string, dto: CreateSubmissionDto) {
    const question = await this.questionsService.findWithRubric(
      dto.questionId,
    );

    if (question.status !== 'approved') {
      throw new NotFoundException('Question not found');
    }

    if (question.type === 'mcq') {
      if (
        dto.selectedOption === undefined ||
        dto.selectedOption < 0 ||
        dto.selectedOption >= question.mcqOptions.length
      ) {
        throw new BadRequestException(
          'A valid selectedOption is required for this question',
        );
      }
    } else if (!dto.answerText || dto.answerText.trim().length === 0) {
      throw new BadRequestException('answerText is required for this question');
    }

    const submission = await this.prisma.submission.create({
      data: {
        userId,
        questionId: dto.questionId,
        answerText: dto.answerText,
        selectedOption: dto.selectedOption,
        status: 'scoring',
      },
    });

    try {
      let result: EvaluationResult;
      let modelUsed: string;

      if (question.type === 'mcq') {
        const isCorrect = dto.selectedOption === question.mcqCorrectIndex;
        const chosenOptionText = question.mcqOptions[dto.selectedOption!];
        const explanation =
          question.mcqExplanation ??
          (isCorrect ? 'Correct answer.' : 'Incorrect answer.');

        result = {
          overallScore: isCorrect ? 5 : 1,
          competencyScores: {
            correctness: {
              score: isCorrect ? 5 : 1,
              evidenceQuote: chosenOptionText,
              justification: explanation,
            },
          },
          strengths: isCorrect ? ['Selected the correct answer'] : [],
          improvements: isCorrect
            ? []
            : ['Review this concept — see the explanation below'],
          actionableTip: explanation,
        };
        modelUsed = 'rule-based';
      } else {
        result = await this.evaluationService.evaluate(
          question,
          question.rubric!,
          dto.answerText!,
        );
        modelUsed = this.evaluationService.modelName;
      }

      const [, evaluation] = await this.prisma.$transaction([
        this.prisma.submission.update({
          where: { id: submission.id },
          data: { status: 'scored' },
        }),
        this.prisma.evaluation.create({
          data: {
            submissionId: submission.id,
            overallScore: result.overallScore,
            competencyScores: result.competencyScores as unknown as Prisma.InputJsonValue,
            strengths: result.strengths,
            improvements: result.improvements,
            actionableTip: result.actionableTip,
            modelUsed,
          },
        }),
      ]);

      return {
        ...submission,
        status: 'scored',
        evaluation,
        idealAnswerPoints: question.idealAnswerPoints,
      };
    } catch (error) {
      await this.prisma.submission.update({
        where: { id: submission.id },
        data: { status: 'failed' },
      });
      throw error;
    }
  }

  async getProgressForUser(userId: string) {
    const submissions = await this.prisma.submission.findMany({
      where: { userId, status: 'scored' },
      select: {
        questionId: true,
        question: { select: { trackId: true } },
        evaluation: { select: { overallScore: true } },
      },
    });

    const questionIdToTrackId: Record<string, string> = {};
    const questions: Record<string, { bestScore: number; attempts: number }> = {};

    for (const s of submissions) {
      if (!s.evaluation) continue;
      questionIdToTrackId[s.questionId] = s.question.trackId;
      const existing = questions[s.questionId];
      if (existing) {
        existing.attempts += 1;
        existing.bestScore = Math.max(existing.bestScore, s.evaluation.overallScore);
      } else {
        questions[s.questionId] = { bestScore: s.evaluation.overallScore, attempts: 1 };
      }
    }

    const trackBestScores: Record<string, number[]> = {};
    for (const [questionId, q] of Object.entries(questions)) {
      const trackId = questionIdToTrackId[questionId];
      (trackBestScores[trackId] ??= []).push(q.bestScore);
    }

    const tracks: Record<string, { attemptedCount: number; avgScore: number }> = {};
    for (const [trackId, scores] of Object.entries(trackBestScores)) {
      tracks[trackId] = {
        attemptedCount: scores.length,
        avgScore: scores.reduce((a, b) => a + b, 0) / scores.length,
      };
    }

    return { questions, tracks };
  }

  async findOne(id: string, userId: string) {
    const submission = await this.prisma.submission.findUnique({
      where: { id },
      include: { evaluation: true, question: { include: { track: true } } },
    });
    if (!submission) {
      throw new NotFoundException('Submission not found');
    }
    if (submission.userId !== userId) {
      throw new ForbiddenException();
    }
    return submission;
  }

  findAllForUser(userId: string) {
    return this.prisma.submission.findMany({
      where: { userId },
      include: { evaluation: true, question: { include: { track: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }
}
