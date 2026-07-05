"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import type { QuestionDifficulty, QuestionType } from "@interview-ai/shared-types";
import { api, ApiError, type QuestionListItem, type SubmissionProgress, type Track } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";

const DIFFICULTIES: { value: QuestionDifficulty | ""; label: string }[] = [
  { value: "", label: "All difficulties" },
  { value: "easy", label: "Easy" },
  { value: "medium", label: "Medium" },
  { value: "hard", label: "Hard" },
];

const TYPES: { value: QuestionType | ""; label: string }[] = [
  { value: "", label: "All types" },
  { value: "code", label: "Code" },
  { value: "mcq", label: "Multiple choice" },
  { value: "subjective", label: "Written" },
];

const TYPE_LABELS: Record<QuestionType, string> = {
  code: "Code",
  mcq: "Multiple choice",
  subjective: "Written",
};

const TYPE_STYLES: Record<QuestionType, string> = {
  code: "bg-blue-500/10 text-blue-700 dark:text-blue-400",
  mcq: "bg-purple-500/10 text-purple-700 dark:text-purple-400",
  subjective: "bg-black/5 text-black/60 dark:bg-white/10 dark:text-white/60",
};

const DIFFICULTY_STYLES: Record<QuestionDifficulty, string> = {
  easy: "bg-green-500/10 text-green-700 dark:text-green-400",
  medium: "bg-amber-500/10 text-amber-700 dark:text-amber-400",
  hard: "bg-red-500/10 text-red-700 dark:text-red-400",
};

export default function TrackQuestionsPage({
  params,
}: {
  params: Promise<{ trackSlug: string }>;
}) {
  const { trackSlug } = use(params);
  const { token } = useAuth();
  const [track, setTrack] = useState<Track | null>(null);
  const [questions, setQuestions] = useState<QuestionListItem[]>([]);
  const [progress, setProgress] = useState<SubmissionProgress | null>(null);
  const [difficulty, setDifficulty] = useState<QuestionDifficulty | "">("");
  const [type, setType] = useState<QuestionType | "">("");
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    api.listTracks().then((tracks) => {
      setTrack(tracks.find((t) => t.slug === trackSlug) ?? null);
    });
  }, [trackSlug]);

  useEffect(() => {
    if (!token) return;
    api.getProgress(token).then(setProgress).catch(() => {});
  }, [token]);

  useEffect(() => {
    setIsLoading(true);
    setError(null);
    api
      .listQuestions({
        trackSlug,
        difficulty: difficulty || undefined,
        type: type || undefined,
      })
      .then(setQuestions)
      .catch((err) =>
        setError(err instanceof ApiError ? err.message : "Failed to load questions"),
      )
      .finally(() => setIsLoading(false));
  }, [trackSlug, difficulty, type]);

  const trackProgress = track ? progress?.tracks[track.id] : undefined;

  return (
    <div>
      <Link href="/practice" className="text-sm underline">
        &larr; All tracks
      </Link>
      <div className="mt-3 mb-1 flex items-center gap-3">
        <h1 className="text-xl font-semibold">{track?.name ?? trackSlug}</h1>
        {token && track && (
          <span className="text-xs text-black/50 dark:text-white/50">
            {trackProgress?.attemptedCount ?? 0}/{track.questionCount} attempted
            {trackProgress && ` · avg ${trackProgress.avgScore.toFixed(1)}`}
          </span>
        )}
      </div>
      {track?.description && (
        <p className="mb-6 text-sm text-black/60 dark:text-white/60">
          {track.description}
        </p>
      )}

      <div className="mb-6 flex gap-3">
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
        <select
          className="rounded border border-black/15 px-3 py-2 text-sm dark:border-white/15 dark:bg-transparent"
          value={type}
          onChange={(e) => setType(e.target.value as QuestionType | "")}
        >
          {TYPES.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </select>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}
      {isLoading ? (
        <p className="text-sm text-black/60 dark:text-white/60">Loading...</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {questions.map((q) => {
            const qProgress = progress?.questions[q.id];
            return (
              <li key={q.id}>
                <Link
                  href={`/practice/${trackSlug}/${q.id}`}
                  className="flex items-center justify-between gap-3 rounded border border-black/10 px-4 py-3 text-sm hover:bg-black/5 dark:border-white/10 dark:hover:bg-white/5"
                >
                  <span className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      checked={!!qProgress}
                      readOnly
                      disabled
                      className="h-4 w-4 shrink-0 accent-black dark:accent-white"
                      aria-label={qProgress ? "Solved" : "Not solved"}
                    />
                    {q.title}
                  </span>
                  <span className="flex shrink-0 items-center gap-2">
                    {qProgress && (
                      <span className="text-xs text-black/50 dark:text-white/50">
                        {qProgress.bestScore.toFixed(1)}/5
                      </span>
                    )}
                    <span
                      className={`rounded px-2 py-0.5 text-xs font-medium ${TYPE_STYLES[q.type]}`}
                    >
                      {TYPE_LABELS[q.type]}
                    </span>
                    <span
                      className={`rounded px-2 py-0.5 text-xs font-medium capitalize ${DIFFICULTY_STYLES[q.difficulty]}`}
                    >
                      {q.difficulty}
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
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
