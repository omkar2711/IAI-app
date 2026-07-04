import type { EvaluationResult, ExperienceLevel, Question, QuestionCategory, QuestionDifficulty, UserRole } from "@interview-ai/shared-types";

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
  category: QuestionCategory;
  difficulty: QuestionDifficulty;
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
}

export interface SubmissionHistoryItem {
  id: string;
  answerText: string;
  status: "pending" | "scoring" | "scored" | "failed";
  createdAt: string;
  question: {
    id: string;
    title: string;
    category: QuestionCategory;
    difficulty: QuestionDifficulty;
  };
  evaluation: EvaluationPayload | null;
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

  listQuestions: (params?: {
    category?: QuestionCategory;
    difficulty?: QuestionDifficulty;
  }) => {
    const search = new URLSearchParams();
    if (params?.category) search.set("category", params.category);
    if (params?.difficulty) search.set("difficulty", params.difficulty);
    const qs = search.toString();
    return request<QuestionListItem[]>(`/questions${qs ? `?${qs}` : ""}`);
  },

  getQuestion: (id: string) =>
    request<Pick<Question, "id" | "title" | "prompt" | "category" | "difficulty">>(
      `/questions/${id}`,
    ),

  submitAnswer: (
    token: string,
    data: { questionId: string; answerText: string },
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

  listSubmissions: (token: string) =>
    request<SubmissionHistoryItem[]>("/submissions", {}, token),

  listInterviews: (token: string) =>
    request<InterviewHistoryItem[]>("/interviews", {}, token),
};

export type { EvaluationResult };
