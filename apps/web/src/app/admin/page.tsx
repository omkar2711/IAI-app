"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { UserRole } from "@interview-ai/shared-types";
import {
  api,
  ApiError,
  type AdminUserItem,
  type PendingQuestionItem,
} from "@/lib/api";
import { useAuth } from "@/lib/auth-context";

type Tab = "approvals" | "users";

const ROLES: UserRole[] = ["learner", "instructor", "admin"];

function tabClass(active: boolean) {
  return `rounded border px-3 py-1.5 ${
    active
      ? "border-black bg-black text-white dark:border-white dark:bg-white dark:text-black"
      : "border-black/15 dark:border-white/15"
  }`;
}

export default function AdminPage() {
  const { user, token, isLoading: authLoading } = useAuth();
  const [tab, setTab] = useState<Tab>("approvals");

  const [pending, setPending] = useState<PendingQuestionItem[]>([]);
  const [isLoadingPending, setIsLoadingPending] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState("");
  const [reviewError, setReviewError] = useState<string | null>(null);

  const [users, setUsers] = useState<AdminUserItem[]>([]);
  const [isLoadingUsers, setIsLoadingUsers] = useState(true);
  const [userError, setUserError] = useState<string | null>(null);

  const refreshPending = () => {
    if (!token) return;
    setIsLoadingPending(true);
    api.listPendingQuestions(token).then(setPending).catch(() => {}).finally(() => setIsLoadingPending(false));
  };

  useEffect(() => {
    refreshPending();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  useEffect(() => {
    if (!token) return;
    setIsLoadingUsers(true);
    api
      .listUsers(token)
      .then(setUsers)
      .catch(() => {})
      .finally(() => setIsLoadingUsers(false));
  }, [token]);

  const onReview = async (
    questionId: string,
    decision: "approved" | "rejected",
  ) => {
    if (!token) return;
    setReviewError(null);
    try {
      await api.reviewQuestion(token, questionId, {
        decision,
        feedback: decision === "rejected" ? feedback : undefined,
      });
      setExpandedId(null);
      setFeedback("");
      refreshPending();
    } catch (err) {
      setReviewError(err instanceof ApiError ? err.message : "Review failed");
    }
  };

  const onRoleChange = async (userId: string, role: UserRole) => {
    if (!token) return;
    setUserError(null);
    try {
      const updated = await api.updateUserRole(token, userId, role);
      setUsers((prev) => prev.map((u) => (u.id === userId ? updated : u)));
    } catch (err) {
      setUserError(err instanceof ApiError ? err.message : "Failed to update role");
    }
  };

  if (!authLoading && (!user || user.role !== "admin")) {
    return (
      <p className="rounded border border-black/10 p-4 text-sm dark:border-white/10">
        <Link href="/login" className="underline">
          Log in
        </Link>{" "}
        as an admin to view this page.
      </p>
    );
  }

  return (
    <div>
      <h1 className="mb-4 text-xl font-semibold">Admin dashboard</h1>

      <div className="mb-6 flex gap-2 text-sm">
        <button type="button" onClick={() => setTab("approvals")} className={tabClass(tab === "approvals")}>
          Approvals ({pending.length})
        </button>
        <button type="button" onClick={() => setTab("users")} className={tabClass(tab === "users")}>
          Users
        </button>
      </div>

      {tab === "approvals" ? (
        <div>
          {isLoadingPending ? (
            <p className="text-sm text-black/60 dark:text-white/60">Loading...</p>
          ) : pending.length === 0 ? (
            <p className="text-sm text-black/60 dark:text-white/60">
              No questions awaiting review.
            </p>
          ) : (
            <ul className="flex flex-col gap-2">
              {pending.map((q) => (
                <li key={q.id} className="rounded border border-black/10 dark:border-white/10">
                  <button
                    onClick={() => {
                      setExpandedId(expandedId === q.id ? null : q.id);
                      setFeedback("");
                      setReviewError(null);
                    }}
                    className="flex w-full items-center justify-between gap-4 px-4 py-3 text-left text-sm"
                  >
                    <span>
                      <span className="font-medium">{q.title}</span>{" "}
                      <span className="text-black/50 dark:text-white/50">
                        &middot; {q.track.name} &middot; {q.type} &middot; {q.difficulty}
                      </span>
                    </span>
                    <span className="shrink-0 text-xs text-black/50 dark:text-white/50">
                      {q.submittedBy?.name ?? "Unknown"}
                    </span>
                  </button>

                  {expandedId === q.id && (
                    <div className="flex flex-col gap-3 border-t border-black/10 px-4 pb-4 dark:border-white/10">
                      <p className="mt-4 whitespace-pre-wrap text-sm leading-relaxed">
                        {q.prompt}
                      </p>

                      {q.type === "mcq" && (
                        <div className="text-sm">
                          <p className="mb-1 font-medium">Options:</p>
                          <ul className="list-inside list-disc">
                            {q.mcqOptions.map((opt, i) => (
                              <li
                                key={i}
                                className={i === q.mcqCorrectIndex ? "font-medium text-green-600" : ""}
                              >
                                {opt} {i === q.mcqCorrectIndex && "(correct)"}
                              </li>
                            ))}
                          </ul>
                          {q.mcqExplanation && (
                            <p className="mt-2 text-black/70 dark:text-white/70">
                              Explanation: {q.mcqExplanation}
                            </p>
                          )}
                        </div>
                      )}

                      {q.type !== "mcq" && q.idealAnswerPoints.length > 0 && (
                        <div className="text-sm">
                          <p className="mb-1 font-medium">What a strong answer covers:</p>
                          <ul className="list-inside list-disc text-black/70 dark:text-white/70">
                            {q.idealAnswerPoints.map((p, i) => (
                              <li key={i}>{p}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {q.type === "code" && q.codeLanguage && (
                        <p className="text-xs text-black/50 dark:text-white/50">
                          Default language: {q.codeLanguage}
                        </p>
                      )}

                      <p className="text-xs text-black/50 dark:text-white/50">
                        Submitted by {q.submittedBy?.name} ({q.submittedBy?.email})
                      </p>

                      <textarea
                        className="min-h-16 rounded border border-black/15 px-3 py-2 text-sm dark:border-white/15 dark:bg-transparent"
                        placeholder="Feedback (required if rejecting)"
                        value={feedback}
                        onChange={(e) => setFeedback(e.target.value)}
                      />

                      {reviewError && <p className="text-sm text-red-600">{reviewError}</p>}

                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => onReview(q.id, "approved")}
                          className="rounded bg-black px-4 py-2 text-sm font-medium text-white dark:bg-white dark:text-black"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => onReview(q.id, "rejected")}
                          className="rounded border border-red-600 px-4 py-2 text-sm font-medium text-red-600"
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : (
        <div>
          {userError && <p className="mb-4 text-sm text-red-600">{userError}</p>}
          {isLoadingUsers ? (
            <p className="text-sm text-black/60 dark:text-white/60">Loading...</p>
          ) : (
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-black/10 text-black/50 dark:border-white/10 dark:text-white/50">
                  <th className="py-2 font-medium">Name</th>
                  <th className="py-2 font-medium">Email</th>
                  <th className="py-2 font-medium">Role</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id} className="border-b border-black/10 dark:border-white/10">
                    <td className="py-2">{u.name}</td>
                    <td className="py-2 text-black/60 dark:text-white/60">{u.email}</td>
                    <td className="py-2">
                      <select
                        className="rounded border border-black/15 px-2 py-1 text-sm dark:border-white/15 dark:bg-transparent"
                        value={u.role}
                        disabled={u.id === user?.id}
                        onChange={(e) => onRoleChange(u.id, e.target.value as UserRole)}
                      >
                        {ROLES.map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
}
