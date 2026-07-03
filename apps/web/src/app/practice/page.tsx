"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { QuestionCategory, QuestionDifficulty } from "@interview-ai/shared-types";
import { api, ApiError, type QuestionListItem } from "@/lib/api";

const CATEGORIES: { value: QuestionCategory | ""; label: string }[] = [
  { value: "", label: "All categories" },
  { value: "dsa", label: "DSA" },
  { value: "system_design", label: "System design" },
  { value: "behavioral", label: "Behavioral" },
];

const DIFFICULTIES: { value: QuestionDifficulty | ""; label: string }[] = [
  { value: "", label: "All difficulties" },
  { value: "easy", label: "Easy" },
  { value: "medium", label: "Medium" },
  { value: "hard", label: "Hard" },
];

export default function PracticePage() {
  const [questions, setQuestions] = useState<QuestionListItem[]>([]);
  const [category, setCategory] = useState<QuestionCategory | "">("");
  const [difficulty, setDifficulty] = useState<QuestionDifficulty | "">("");
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    setIsLoading(true);
    setError(null);
    api
      .listQuestions({
        category: category || undefined,
        difficulty: difficulty || undefined,
      })
      .then(setQuestions)
      .catch((err) =>
        setError(err instanceof ApiError ? err.message : "Failed to load questions"),
      )
      .finally(() => setIsLoading(false));
  }, [category, difficulty]);

  return (
    <div>
      <h1 className="mb-6 text-xl font-semibold">Practice questions</h1>

      <div className="mb-6 flex gap-3">
        <select
          className="rounded border border-black/15 px-3 py-2 text-sm dark:border-white/15 dark:bg-transparent"
          value={category}
          onChange={(e) => setCategory(e.target.value as QuestionCategory | "")}
        >
          {CATEGORIES.map((c) => (
            <option key={c.value} value={c.value}>
              {c.label}
            </option>
          ))}
        </select>
        <select
          className="rounded border border-black/15 px-3 py-2 text-sm dark:border-white/15 dark:bg-transparent"
          value={difficulty}
          onChange={(e) => setDifficulty(e.target.value as QuestionDifficulty | "")}
        >
          {DIFFICULTIES.map((d) => (
            <option key={d.value} value={d.value}>
              {d.label}
            </option>
          ))}
        </select>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}
      {isLoading ? (
        <p className="text-sm text-black/60 dark:text-white/60">Loading...</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {questions.map((q) => (
            <li key={q.id}>
              <Link
                href={`/practice/${q.id}`}
                className="flex items-center justify-between rounded border border-black/10 px-4 py-3 text-sm hover:bg-black/5 dark:border-white/10 dark:hover:bg-white/5"
              >
                <span>{q.title}</span>
                <span className="text-black/50 dark:text-white/50">
                  {q.category.replace("_", " ")} &middot; {q.difficulty}
                </span>
              </Link>
            </li>
          ))}
          {questions.length === 0 && (
            <p className="text-sm text-black/60 dark:text-white/60">
              No questions match these filters.
            </p>
          )}
        </ul>
      )}
    </div>
  );
}
