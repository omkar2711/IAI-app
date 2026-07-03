import type { EvaluationResult } from '@interview-ai/shared-types';

export interface RubricCompetency {
  id: string;
  label: string;
  weight: number;
}

export interface EvaluationInput {
  questionTitle: string;
  questionPrompt: string;
  idealAnswerPoints: string[];
  competencies: RubricCompetency[];
  scoreBands: Record<string, string>;
  answerText: string;
}

export interface LlmProvider {
  readonly modelName: string;
  evaluate(input: EvaluationInput): Promise<EvaluationResult>;
}

export const LLM_PROVIDER = Symbol('LLM_PROVIDER');
