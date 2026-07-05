"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  api,
  ApiError,
  type InterviewHistoryItem,
  type SubmissionHistoryItem,
} from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { EvaluationResultView } from "@/components/evaluation-result";

type Tab = "practice" | "interviews";

function formatDate(iso: string) {
  return new Date(iso).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export default function HistoryPage() {
  const { token, user, isLoading: authLoading } = useAuth();
  const [tab, setTab] = useState<Tab>("practice");
  const [submissions, setSubmissions] = useState<SubmissionHistoryItem[]>([]);
  const [interviews, setInterviews] = useState<InterviewHistoryItem[]>([]);
  const [expandedSubmission, setExpandedSubmission] = useState<string | null>(
    null,
  );
  const [expandedInterview, setExpandedInterview] = useState<string | null>(
    null,
  );
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!token) return;
    setIsLoading(true);
    setError(null);
    Promise.all([api.listSubmissions(token), api.listInterviews(token)])
      .then(([subs, ivs]) => {
        setSubmissions(subs);
        setInterviews(ivs);
      })
      .catch((err) =>
        setError(err instanceof ApiError ? err.message : "Failed to load history"),
      )
      .finally(() => setIsLoading(false));
  }, [token]);

  if (!authLoading && !user) {
    return (
      <p className="rounded border border-black/10 p-4 text-sm dark:border-white/10">
        <Link href="/login" className="underline">
          Log in
        </Link>{" "}
        to view your history.
      </p>
    );
  }

  return (
    <div>
      <h1 className="mb-4 text-xl font-semibold">History</h1>

      <div className="mb-6 flex gap-2 text-sm">
        <button
          type="button"
          onClick={() => setTab("practice")}
          className={`rounded border px-3 py-1.5 ${
            tab === "practice"
              ? "border-black bg-black text-white dark:border-white dark:bg-white dark:text-black"
              : "border-black/15 dark:border-white/15"
          }`}
        >
          Practice ({submissions.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("interviews")}
          className={`rounded border px-3 py-1.5 ${
            tab === "interviews"
              ? "border-black bg-black text-white dark:border-white dark:bg-white dark:text-black"
              : "border-black/15 dark:border-white/15"
          }`}
        >
          Mock interviews ({interviews.length})
        </button>
      </div>

      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}

      {isLoading ? (
        <p className="text-sm text-black/60 dark:text-white/60">Loading...</p>
      ) : tab === "practice" ? (
        submissions.length === 0 ? (
          <p className="text-sm text-black/60 dark:text-white/60">
            No practice submissions yet.{" "}
            <Link href="/practice" className="underline">
              Try a question
            </Link>
            .
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {submissions.map((s) => (
              <li
                key={s.id}
                className="rounded border border-black/10 dark:border-white/10"
              >
                <button
                  onClick={() =>
                    setExpandedSubmission(
                      expandedSubmission === s.id ? null : s.id,
                    )
                  }
                  className="flex w-full items-center justify-between gap-4 px-4 py-3 text-left text-sm"
                >
                  <span>
                    <span className="font-medium">{s.question.title}</span>{" "}
                    <span className="text-black/50 dark:text-white/50">
                      &middot; {s.question.track.name} &middot;{" "}
                      {formatDate(s.createdAt)}
                    </span>
                  </span>
                  <span className="shrink-0 text-black/50 dark:text-white/50">
                    {s.evaluation
                      ? `${s.evaluation.overallScore.toFixed(1)} / 5`
                      : s.status}
                  </span>
                </button>
                {expandedSubmission === s.id && (
                  <div className="border-t border-black/10 px-4 pb-4 dark:border-white/10">
                    {s.question.type === "code" ? (
                      <pre className="mt-4 overflow-x-auto rounded bg-black/5 p-3 text-xs dark:bg-white/10">
                        <code>{s.answerText}</code>
                      </pre>
                    ) : s.question.type === "mcq" ? (
                      <div className="mt-4 text-sm">
                        <p>
                          <span className="font-medium">Selected: </span>
                          {s.selectedOption !== null
                            ? s.question.mcqOptions[s.selectedOption]
                            : "—"}
                        </p>
                        {s.evaluation && (
                          <p
                            className={`mt-1 font-medium ${
                              s.evaluation.overallScore >= 3
                                ? "text-green-600"
                                : "text-red-600"
                            }`}
                          >
                            {s.evaluation.overallScore >= 3 ? "Correct" : "Incorrect"}
                          </p>
                        )}
                      </div>
                    ) : (
                      <p className="mt-4 whitespace-pre-wrap text-sm text-black/70 dark:text-white/70">
                        {s.answerText}
                      </p>
                    )}
                    {s.evaluation && (
                      <EvaluationResultView
                        evaluation={s.evaluation}
                        title="Evaluation"
                      />
                    )}
                    {s.question.idealAnswerPoints.length > 0 && (
                      <div className="mt-4 rounded border border-black/10 p-4 dark:border-white/10">
                        <h3 className="mb-2 text-sm font-medium">
                          What a strong answer covers
                        </h3>
                        <ul className="list-inside list-disc text-sm text-black/70 dark:text-white/70">
                          {s.question.idealAnswerPoints.map((point, i) => (
                            <li key={i}>{point}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
              </li>
            ))}
          </ul>
        )
      ) : interviews.length === 0 ? (
        <p className="text-sm text-black/60 dark:text-white/60">
          No mock interviews yet.{" "}
          <Link href="/interview" className="underline">
            Start one
          </Link>
          .
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {interviews.map((iv) => (
            <li
              key={iv.id}
              className="rounded border border-black/10 dark:border-white/10"
            >
              <button
                onClick={() =>
                  setExpandedInterview(expandedInterview === iv.id ? null : iv.id)
                }
                className="flex w-full items-center justify-between gap-4 px-4 py-3 text-left text-sm"
              >
                <span>
                  <span className="font-medium">{iv.role}</span>{" "}
                  <span className="text-black/50 dark:text-white/50">
                    &middot; {iv.experienceLevel} &middot; {iv.questionCount}{" "}
                    questions &middot; {formatDate(iv.startedAt)}
                  </span>
                </span>
                <span className="shrink-0 text-black/50 dark:text-white/50">
                  {iv.evaluation
                    ? `${iv.evaluation.overallScore.toFixed(1)} / 5`
                    : iv.status}
                </span>
              </button>
              {expandedInterview === iv.id && (
                <div className="flex flex-col gap-4 border-t border-black/10 px-4 pb-4 dark:border-white/10">
                  <div className="mt-4 flex flex-col gap-4">
                    {iv.turns.map((t) => (
                      <div key={t.turnNumber}>
                        <p className="text-sm font-medium">
                          Q{t.turnNumber}. {t.question}
                        </p>
                        <p className="mt-1 whitespace-pre-wrap pl-4 text-sm text-black/70 dark:text-white/70">
                          {t.answerText ?? (
                            <span className="italic text-black/40 dark:text-white/40">
                              Not answered
                            </span>
                          )}
                        </p>
                      </div>
                    ))}
                  </div>
                  {iv.evaluation ? (
                    <EvaluationResultView
                      evaluation={iv.evaluation}
                      title="Interview results"
                    />
                  ) : (
                    <p className="text-sm text-black/60 dark:text-white/60">
                      This interview is still in progress or ended without a
                      final score.
                    </p>
                  )}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
