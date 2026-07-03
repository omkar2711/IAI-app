import { Injectable, NotFoundException } from '@nestjs/common';
import { QuestionCategory, QuestionDifficulty } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class QuestionsService {
  constructor(private readonly prisma: PrismaService) {}

  findAll(category?: QuestionCategory, difficulty?: QuestionDifficulty) {
    return this.prisma.question.findMany({
      where: { category, difficulty },
      select: {
        id: true,
        title: true,
        category: true,
        difficulty: true,
      },
      orderBy: { createdAt: 'asc' },
    });
  }

  async findOne(id: string) {
    // Deliberately omits idealAnswerPoints/rubric — those are grading
    // criteria and shouldn't leak to the candidate before they answer.
    const question = await this.prisma.question.findUnique({
      where: { id },
      select: {
        id: true,
        title: true,
        prompt: true,
        category: true,
        difficulty: true,
      },
    });
    if (!question) {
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
}
