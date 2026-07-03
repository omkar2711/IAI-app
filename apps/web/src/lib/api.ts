import type { EvaluationResult, Question, QuestionCategory, QuestionDifficulty } from "@interview-ai/shared-types";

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

export interface SubmissionWithEvaluation {
  id: string;
  status: "pending" | "scoring" | "scored" | "failed";
  evaluation: {
    overallScore: number;
    competencyScores: Record<
      string,
      { score: number; evidenceQuote: string; justification: string }
    >;
    strengths: string[];
    improvements: string[];
    actionableTip: string;
  } | null;
}

export const api = {
  register: (data: { email: string; password: string; name: string }) =>
    request<AuthResponse>("/auth/register", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  login: (data: { email: string; password: string }) =>
    request<AuthResponse>("/auth/login", {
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
};

export type { EvaluationResult };
