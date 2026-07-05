import type { ExperienceLevel } from '@prisma/client';
import type { EvaluationResult } from '@interview-ai/shared-types';

export interface RubricCompetency {
  id: string;
  label: string;
  weight: number;
}

export interface EvaluationInput {
  questionTitle: string;
  questionPrompt: string;
  questionType: 'code' | 'subjective';
  idealAnswerPoints: string[];
  competencies: RubricCompetency[];
  scoreBands: Record<string, string>;
  answerText: string;
}

export interface InterviewTurnRecord {
  question: string;
  answerText: string | null;
}

export interface NextQuestionInput {
  role: string;
  experienceLevel: ExperienceLevel;
  skills: string[];
  jdText: string | null;
  turns: InterviewTurnRecord[];
}

export interface InterviewEvaluationInput {
  role: string;
  experienceLevel: ExperienceLevel;
  skills: string[];
  jdText: string | null;
  turns: InterviewTurnRecord[];
}

export interface LlmProvider {
  readonly modelName: string;
  evaluate(input: EvaluationInput): Promise<EvaluationResult>;
  generateNextQuestion(input: NextQuestionInput): Promise<string>;
  evaluateInterview(input: InterviewEvaluationInput): Promise<EvaluationResult>;
}

export const LLM_PROVIDER = Symbol('LLM_PROVIDER');
