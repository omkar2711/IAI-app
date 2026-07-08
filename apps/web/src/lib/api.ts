import type { EvaluationResult, ExperienceLevel, Question, QuestionDifficulty, QuestionReviewStatus, QuestionType, Track, UserRole } from "@interview-ai/shared-types";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null,
): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({ message: res.statusText }));
    const message = Array.isArray(body.message)
      ? body.message.join(", ")
      : body.message ?? res.statusText;
    throw new ApiError(message, res.status);
  }

  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
}

export interface AuthResponse {
  accessToken: string;
  user: AuthUser;
}

export interface QuestionListItem {
  id: string;
  title: string;
  type: QuestionType;
  difficulty: QuestionDifficulty;
  track: { slug: string; name: string };
}

export interface EvaluationPayload {
  overallScore: number;
  competencyScores: Record<
    string,
    { score: number; evidenceQuote: string; justification: string }
  >;
  strengths: string[];
  improvements: string[];
  actionableTip: string;
}

export interface SubmissionWithEvaluation {
  id: string;
  status: "pending" | "scoring" | "scored" | "failed";
  evaluation: EvaluationPayload | null;
  idealAnswerPoints: string[];
}

export interface SubmissionHistoryItem {
  id: string;
  answerText: string | null;
  selectedOption: number | null;
  status: "pending" | "scoring" | "scored" | "failed";
  createdAt: string;
  question: {
    id: string;
    title: string;
    type: QuestionType;
    difficulty: QuestionDifficulty;
    mcqOptions: string[];
    idealAnswerPoints: string[];
    track: { slug: string; name: string };
  };
  evaluation: EvaluationPayload | null;
}

export interface SubmissionProgress {
  questions: Record<string, { bestScore: number; attempts: number }>;
  tracks: Record<string, { attemptedCount: number; avgScore: number }>;
}

export interface InterviewTurnItem {
  turnNumber: number;
  question: string;
  answerText: string | null;
}

export interface InterviewHistoryItem {
  id: string;
  role: string;
  experienceLevel: ExperienceLevel;
  status: "in_progress" | "completed" | "abandoned";
  questionCount: number;
  startedAt: string;
  endedAt: string | null;
  turns: InterviewTurnItem[];
  evaluation: EvaluationPayload | null;
}

export interface StartInterviewResponse {
  sessionId: string;
  question: string;
  questionNumber: number;
  totalQuestions: number;
  timeLimitMinutes: number;
}

export type SubmitInterviewAnswerResponse =
  | { done: false; question: string; questionNumber: number }
  | { done: true; evaluation: EvaluationPayload };

export interface InstructorQuestionItem {
  id: string;
  title: string;
  type: QuestionType;
  difficulty: QuestionDifficulty;
  status: QuestionReviewStatus;
  reviewFeedback: string | null;
  createdAt: string;
  track: { slug: string; name: string };
}

export interface PendingQuestionItem {
  id: string;
  title: string;
  prompt: string;
  type: QuestionType;
  difficulty: QuestionDifficulty;
  codeLanguage: string | null;
  mcqOptions: string[];
  mcqCorrectIndex: number | null;
  mcqExplanation: string | null;
  idealAnswerPoints: string[];
  createdAt: string;
  track: { slug: string; name: string };
  submittedBy: { id: string; name: string; email: string } | null;
}

export interface AdminUserItem {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  createdAt: string;
}

export interface CreateQuestionInput {
  title: string;
  prompt: string;
  type: QuestionType;
  trackId: string;
  difficulty: QuestionDifficulty;
  idealAnswerPoints?: string[];
  codeLanguage?: string;
  mcqOptions?: string[];
  mcqCorrectIndex?: number;
  mcqExplanation?: string;
}

export const api = {
  register: (data: { email: string; password: string; name: string }) =>
    request<AuthResponse>("/auth/register", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  login: (data: { email: string; password: string; role: UserRole }) =>
    request<AuthResponse>("/auth/login", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  googleLogin: (data: { idToken: string; role: UserRole }) =>
    request<AuthResponse>("/auth/google", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  listTracks: () => request<Track[]>("/tracks"),

  listQuestions: (params?: {
    trackSlug?: string;
    difficulty?: QuestionDifficulty;
    type?: QuestionType;
  }) => {
    const search = new URLSearchParams();
    if (params?.trackSlug) search.set("trackSlug", params.trackSlug);
    if (params?.difficulty) search.set("difficulty", params.difficulty);
    if (params?.type) search.set("type", params.type);
    const qs = search.toString();
    return request<QuestionListItem[]>(`/questions${qs ? `?${qs}` : ""}`);
  },

  getQuestion: (id: string) =>
    request<
      Pick<Question, "id" | "title" | "prompt" | "type" | "difficulty" | "codeLanguage" | "mcqOptions" | "track">
    >(`/questions/${id}`),

  submitAnswer: (
    token: string,
    data: { questionId: string; answerText?: string; selectedOption?: number },
  ) =>
    request<SubmissionWithEvaluation>(
      "/submissions",
      { method: "POST", body: JSON.stringify(data) },
      token,
    ),

  startInterview: (
    token: string,
    data: {
      role: string;
      experienceLevel: ExperienceLevel;
      skills?: string[];
      jdText?: string;
    },
  ) =>
    request<StartInterviewResponse>(
      "/interviews",
      { method: "POST", body: JSON.stringify(data) },
      token,
    ),

  submitInterviewAnswer: (token: string, sessionId: string, answerText: string) =>
    request<SubmitInterviewAnswerResponse>(
      `/interviews/${sessionId}/answer`,
      { method: "POST", body: JSON.stringify({ answerText }) },
      token,
    ),

  getInterview: (token: string, sessionId: string) =>
    request<InterviewHistoryItem>(`/interviews/${sessionId}`, {}, token),

  listSubmissions: (token: string) =>
    request<SubmissionHistoryItem[]>("/submissions", {}, token),

  getProgress: (token: string) =>
    request<SubmissionProgress>("/submissions/progress", {}, token),

  listInterviews: (token: string) =>
    request<InterviewHistoryItem[]>("/interviews", {}, token),

  createQuestion: (token: string, data: CreateQuestionInput) =>
    request<InstructorQuestionItem>(
      "/questions",
      { method: "POST", body: JSON.stringify(data) },
      token,
    ),

  listMyQuestions: (token: string) =>
    request<InstructorQuestionItem[]>("/questions/mine", {}, token),

  listPendingQuestions: (token: string) =>
    request<PendingQuestionItem[]>("/questions/pending", {}, token),

  reviewQuestion: (
    token: string,
    questionId: string,
    data: { decision: "approved" | "rejected"; feedback?: string },
  ) =>
    request<PendingQuestionItem>(
      `/questions/${questionId}/review`,
      { method: "PATCH", body: JSON.stringify(data) },
      token,
    ),

  listUsers: (token: string) => request<AdminUserItem[]>("/users", {}, token),

  updateUserRole: (token: string, userId: string, role: UserRole) =>
    request<AdminUserItem>(
      `/users/${userId}/role`,
      { method: "PATCH", body: JSON.stringify({ role }) },
      token,
    ),

  synthesizeSpeech: async (token: string, text: string): Promise<Blob> => {
    const res = await fetch(`${API_URL}/speech/speak`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ text }),
    });
    if (!res.ok) {
      throw new ApiError("Speech synthesis failed", res.status);
    }
    return res.blob();
  },
};

export type { EvaluationResult, Track };
