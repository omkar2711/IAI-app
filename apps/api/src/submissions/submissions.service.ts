import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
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

    const submission = await this.prisma.submission.create({
      data: {
        userId,
        questionId: dto.questionId,
        answerText: dto.answerText,
        status: 'scoring',
      },
    });

    try {
      const result = await this.evaluationService.evaluate(
        question,
        question.rubric,
        dto.answerText,
      );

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
            modelUsed: this.evaluationService.modelName,
          },
        }),
      ]);

      return { ...submission, status: 'scored', evaluation };
    } catch (error) {
      await this.prisma.submission.update({
        where: { id: submission.id },
        data: { status: 'failed' },
      });
      throw error;
    }
  }

  async findOne(id: string, userId: string) {
    const submission = await this.prisma.submission.findUnique({
      where: { id },
      include: { evaluation: true, question: true },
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
      include: { evaluation: true, question: true },
      orderBy: { createdAt: 'desc' },
    });
  }
}
