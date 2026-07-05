import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { QuestionDifficulty, QuestionType } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateQuestionDto } from './dto/create-question.dto';
import { ReviewQuestionDto } from './dto/review-question.dto';

@Injectable()
export class QuestionsService {
  constructor(private readonly prisma: PrismaService) {}

  findAll(trackSlug?: string, difficulty?: QuestionDifficulty, type?: QuestionType) {
    return this.prisma.question.findMany({
      where: {
        status: 'approved',
        difficulty,
        type,
        track: trackSlug ? { slug: trackSlug } : undefined,
      },
      select: {
        id: true,
        title: true,
        type: true,
        difficulty: true,
        track: { select: { slug: true, name: true } },
      },
      orderBy: { createdAt: 'asc' },
    });
  }

  async findOne(id: string) {
    // Deliberately omits idealAnswerPoints/rubric/mcqCorrectIndex/mcqExplanation
    // — those are grading criteria and shouldn't leak to the candidate before
    // they answer. mcqOptions IS included — the candidate needs to see the
    // choices, just not which one is correct. Also only ever returns
    // approved questions — pending/rejected ones don't exist as far as the
    // public API is concerned.
    const question = await this.prisma.question.findUnique({
      where: { id },
      select: {
        id: true,
        title: true,
        prompt: true,
        type: true,
        difficulty: true,
        codeLanguage: true,
        mcqOptions: true,
        status: true,
        track: { select: { slug: true, name: true } },
      },
    });
    if (!question || question.status !== 'approved') {
      throw new NotFoundException('Question not found');
    }
    return question;
  }

  async findWithRubric(id: string) {
    const question = await this.prisma.question.findUnique({
      where: { id },
      include: { rubric: true },
    });
    if (!question) {
      throw new NotFoundException('Question not found');
    }
    return question;
  }

  private async getDefaultRubricId(
    type: QuestionType,
    trackSlug: string,
  ): Promise<string | null> {
    if (type === 'mcq') return null;
    const rubricName =
      type === 'code'
        ? 'Code answer rubric'
        : trackSlug === 'behavioral'
          ? 'Behavioral (STAR) rubric'
          : 'Technical answer rubric';
    const rubric = await this.prisma.rubric.findFirst({
      where: { name: rubricName },
    });
    return rubric?.id ?? null;
  }

  async createSubmission(instructorId: string, dto: CreateQuestionDto) {
    const track = await this.prisma.track.findUnique({
      where: { id: dto.trackId },
    });
    if (!track) {
      throw new BadRequestException('Invalid track');
    }

    if (dto.type === 'mcq') {
      if (!dto.mcqOptions || dto.mcqOptions.length < 2) {
        throw new BadRequestException('MCQ questions need at least 2 options');
      }
      if (
        dto.mcqCorrectIndex === undefined ||
        dto.mcqCorrectIndex < 0 ||
        dto.mcqCorrectIndex >= dto.mcqOptions.length
      ) {
        throw new BadRequestException('A valid mcqCorrectIndex is required');
      }
    }

    const rubricId = await this.getDefaultRubricId(dto.type, track.slug);

    return this.prisma.question.create({
      data: {
        title: dto.title,
        prompt: dto.prompt,
        type: dto.type,
        trackId: dto.trackId,
        difficulty: dto.difficulty,
        idealAnswerPoints: dto.idealAnswerPoints ?? [],
        codeLanguage: dto.codeLanguage,
        mcqOptions: dto.mcqOptions ?? [],
        mcqCorrectIndex: dto.mcqCorrectIndex,
        mcqExplanation: dto.mcqExplanation,
        rubricId,
        status: 'pending',
        submittedById: instructorId,
      },
      include: { track: { select: { slug: true, name: true } } },
    });
  }

  findMineForInstructor(instructorId: string) {
    return this.prisma.question.findMany({
      where: { submittedById: instructorId },
      include: { track: { select: { slug: true, name: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  findPendingForReview() {
    return this.prisma.question.findMany({
      where: { status: 'pending' },
      include: {
        track: { select: { slug: true, name: true } },
        submittedBy: { select: { id: true, name: true, email: true } },
      },
      orderBy: { createdAt: 'asc' },
    });
  }

  async review(id: string, adminId: string, dto: ReviewQuestionDto) {
    const question = await this.prisma.question.findUnique({ where: { id } });
    if (!question) {
      throw new NotFoundException('Question not found');
    }
    if (question.status !== 'pending') {
      throw new BadRequestException('This question has already been reviewed');
    }

    return this.prisma.question.update({
      where: { id },
      data: {
        status: dto.decision,
        reviewedById: adminId,
        reviewedAt: new Date(),
        reviewFeedback: dto.feedback,
      },
    });
  }
}
