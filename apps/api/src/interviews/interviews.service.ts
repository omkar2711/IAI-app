import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { InterviewConductorService } from '../ai/interview-conductor.service';
import { buildIntroQuestion } from '../ai/interview-prompt';
import { StartInterviewDto } from './dto/start-interview.dto';
import { SubmitAnswerDto } from './dto/submit-answer.dto';

const MAX_QUESTIONS = 10;
const TIME_LIMIT_MS = 15 * 60 * 1000;

@Injectable()
export class InterviewsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly conductor: InterviewConductorService,
  ) {}

  async start(userId: string, dto: StartInterviewDto) {
    const skills = dto.skills ?? [];
    const jdText = dto.jdText ?? null;
    const introQuestion = buildIntroQuestion(dto.role);

    const session = await this.prisma.interviewSession.create({
      data: {
        userId,
        role: dto.role,
        experienceLevel: dto.experienceLevel,
        skills,
        jdText,
        questionCount: 1,
        turns: {
          create: { turnNumber: 1, question: introQuestion },
        },
      },
    });

    return {
      sessionId: session.id,
      question: introQuestion,
      questionNumber: 1,
      totalQuestions: MAX_QUESTIONS,
      timeLimitMinutes: TIME_LIMIT_MS / 60000,
    };
  }

  async submitAnswer(userId: string, sessionId: string, dto: SubmitAnswerDto) {
    const session = await this.prisma.interviewSession.findUnique({
      where: { id: sessionId },
      include: { turns: { orderBy: { turnNumber: 'asc' } } },
    });
    if (!session) {
      throw new NotFoundException('Interview session not found');
    }
    if (session.userId !== userId) {
      throw new ForbiddenException();
    }
    if (session.status !== 'in_progress') {
      throw new BadRequestException('Interview session already ended');
    }

    const pendingTurn = session.turns.find((t) => t.answerText === null);
    if (!pendingTurn) {
      throw new BadRequestException('No pending question awaiting an answer');
    }

    await this.prisma.interviewTurn.update({
      where: { id: pendingTurn.id },
      data: { answerText: dto.answerText },
    });

    const answeredTurns = session.turns.map((t) =>
      t.id === pendingTurn.id ? { ...t, answerText: dto.answerText } : t,
    );

    const elapsedMs = Date.now() - session.startedAt.getTime();
    const shouldEnd =
      answeredTurns.length >= MAX_QUESTIONS || elapsedMs >= TIME_LIMIT_MS;

    const context = {
      role: session.role,
      experienceLevel: session.experienceLevel,
      skills: session.skills,
      jdText: session.jdText,
      turns: answeredTurns.map((t) => ({
        question: t.question,
        answerText: t.answerText,
      })),
    };

    if (shouldEnd) {
      const result = await this.conductor.evaluateInterview(context);

      const [, evaluation] = await this.prisma.$transaction([
        this.prisma.interviewSession.update({
          where: { id: session.id },
          data: { status: 'completed', endedAt: new Date() },
        }),
        this.prisma.interviewEvaluation.create({
          data: {
            sessionId: session.id,
            overallScore: result.overallScore,
            competencyScores: result.competencyScores as unknown as Prisma.InputJsonValue,
            strengths: result.strengths,
            improvements: result.improvements,
            actionableTip: result.actionableTip,
            modelUsed: this.conductor.modelName,
          },
        }),
      ]);

      return { done: true as const, evaluation };
    }

    const nextQuestion = await this.conductor.nextQuestion(context);
    const nextTurnNumber = answeredTurns.length + 1;

    await this.prisma.$transaction([
      this.prisma.interviewTurn.create({
        data: {
          sessionId: session.id,
          turnNumber: nextTurnNumber,
          question: nextQuestion,
        },
      }),
      this.prisma.interviewSession.update({
        where: { id: session.id },
        data: { questionCount: nextTurnNumber },
      }),
    ]);

    return {
      done: false as const,
      question: nextQuestion,
      questionNumber: nextTurnNumber,
    };
  }

  findAllForUser(userId: string) {
    return this.prisma.interviewSession.findMany({
      where: { userId },
      include: {
        evaluation: true,
        turns: { orderBy: { turnNumber: 'asc' } },
      },
      orderBy: { startedAt: 'desc' },
    });
  }

  async findOne(id: string, userId: string) {
    const session = await this.prisma.interviewSession.findUnique({
      where: { id },
      include: {
        turns: { orderBy: { turnNumber: 'asc' } },
        evaluation: true,
      },
    });
    if (!session) {
      throw new NotFoundException('Interview session not found');
    }
    if (session.userId !== userId) {
      throw new ForbiddenException();
    }
    return session;
  }
}
