import { Inject, Injectable } from '@nestjs/common';
import { Question, Rubric } from '@prisma/client';
import { LLM_PROVIDER } from './evaluation.types';
import type { LlmProvider } from './evaluation.types';
import type { RubricCompetency } from './evaluation.types';

@Injectable()
export class EvaluationService {
  constructor(
    @Inject(LLM_PROVIDER) private readonly provider: LlmProvider,
  ) {}

  get modelName() {
    return this.provider.modelName;
  }

  evaluate(question: Question, rubric: Rubric, answerText: string) {
    return this.provider.evaluate({
      questionTitle: question.title,
      questionPrompt: question.prompt,
      questionType: question.type === 'code' ? 'code' : 'subjective',
      idealAnswerPoints: question.idealAnswerPoints,
      competencies: rubric.competencies as unknown as RubricCompetency[],
      scoreBands: rubric.scoreBands as Record<string, string>,
      answerText,
    });
  }
}
