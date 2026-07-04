export type QuestionCategory = "dsa" | "system_design" | "behavioral";
export type QuestionDifficulty = "easy" | "medium" | "hard";
export type UserRole = "learner" | "instructor" | "admin";
export type ExperienceLevel = "fresher" | "junior" | "mid" | "senior";

export interface Question {
  id: string;
  title: string;
  prompt: string;
  category: QuestionCategory;
  difficulty: QuestionDifficulty;
  idealAnswerPoints: string[];
}

export interface CompetencyScore {
  score: number;
  evidenceQuote: string;
  justification: string;
}

export interface EvaluationResult {
  overallScore: number;
  competencyScores: Record<string, CompetencyScore>;
  strengths: string[];
  improvements: string[];
  actionableTip: string;
}

export interface Submission {
  id: string;
  questionId: string;
  answerText: string;
  status: "pending" | "scoring" | "scored" | "failed";
  createdAt: string;
}
