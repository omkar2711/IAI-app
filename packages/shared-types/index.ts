export type QuestionType = "code" | "mcq" | "subjective";
export type QuestionDifficulty = "easy" | "medium" | "hard";
export type UserRole = "learner" | "instructor" | "admin";
export type ExperienceLevel = "fresher" | "junior" | "mid" | "senior";
export type TrackGroup = "full_stack" | "dsa" | "data_science" | "aptitude" | "general";
export type QuestionReviewStatus = "pending" | "approved" | "rejected";

export interface Track {
  id: string;
  slug: string;
  name: string;
  group: TrackGroup;
  description: string | null;
  questionCount: number;
}

export interface Question {
  id: string;
  title: string;
  prompt: string;
  type: QuestionType;
  difficulty: QuestionDifficulty;
  codeLanguage: string | null;
  mcqOptions: string[];
  track: { slug: string; name: string };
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
  answerText: string | null;
  selectedOption: number | null;
  status: "pending" | "scoring" | "scored" | "failed";
  createdAt: string;
}
