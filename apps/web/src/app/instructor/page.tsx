"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { QuestionDifficulty, QuestionType } from "@interview-ai/shared-types";
import { api, ApiError, type InstructorQuestionItem, type Track } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";

type Tab = "questions" | "sessions";

const TYPES: { value: QuestionType; label: string }[] = [
  { value: "subjective", label: "Written" },
  { value: "code", label: "Code" },
  { value: "mcq", label: "Multiple choice" },
];

const DIFFICULTIES: { value: QuestionDifficulty; label: string }[] = [
  { value: "easy", label: "Easy" },
  { value: "medium", label: "Medium" },
  { value: "hard", label: "Hard" },
];

const STATUS_STYLES: Record<string, string> = {
  pending: "bg-amber-500/10 text-amber-700 dark:text-amber-400",
  approved: "bg-green-500/10 text-green-700 dark:text-green-400",
  rejected: "bg-red-500/10 text-red-700 dark:text-red-400",
};

function tabClass(active: boolean) {
  return `rounded border px-3 py-1.5 ${
    active
      ? "border-black bg-black text-white dark:border-white dark:bg-white dark:text-black"
      : "border-black/15 dark:border-white/15"
  }`;
}

export default function InstructorPage() {
  const { user, token, isLoading: authLoading } = useAuth();
  const [tab, setTab] = useState<Tab>("questions");
  const [tracks, setTracks] = useState<Track[]>([]);
  const [myQuestions, setMyQuestions] = useState<InstructorQuestionItem[]>([]);
  const [isLoadingList, setIsLoadingList] = useState(true);

  const [title, setTitle] = useState("");
  const [prompt, setPrompt] = useState("");
  const [type, setType] = useState<QuestionType>("subjective");
  const [trackId, setTrackId] = useState("");
  const [difficulty, setDifficulty] = useState<QuestionDifficulty>("easy");
  const [idealAnswerPoints, setIdealAnswerPoints] = useState("");
  const [codeLanguage, setCodeLanguage] = useState("javascript");
  const [mcqOptions, setMcqOptions] = useState(["", "", "", ""]);
  const [mcqCorrectIndex, setMcqCorrectIndex] = useState(0);
  const [mcqExplanation, setMcqExplanation] = useState("");

  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    api.listTracks().then((t) => {
      setTracks(t);
      if (t[0]) setTrackId(t[0].id);
    });
  }, []);

  useEffect(() => {
    if (!token) return;
    setIsLoadingList(true);
    api
      .listMyQuestions(token)
      .then(setMyQuestions)
      .catch(() => {})
      .finally(() => setIsLoadingList(false));
  }, [token]);

  const refreshQuestions = () => {
    if (!token) return;
    api.listMyQuestions(token).then(setMyQuestions).catch(() => {});
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setError(null);
    setSuccess(null);
    setIsSubmitting(true);
    try {
      await api.createQuestion(token, {
        title,
        prompt,
        type,
        trackId,
        difficulty,
        idealAnswerPoints:
          type !== "mcq"
            ? idealAnswerPoints
                .split("\n")
                .map((s) => s.trim())
                .filter(Boolean)
            : undefined,
        codeLanguage: type === "code" ? codeLanguage : undefined,
        mcqOptions:
          type === "mcq" ? mcqOptions.map((o) => o.trim()).filter(Boolean) : undefined,
        mcqCorrectIndex: type === "mcq" ? mcqCorrectIndex : undefined,
        mcqExplanation: type === "mcq" ? mcqExplanation : undefined,
      });
      setSuccess("Question submitted for review.");
      setTitle("");
      setPrompt("");
      setIdealAnswerPoints("");
      setMcqOptions(["", "", "", ""]);
      setMcqExplanation("");
      refreshQuestions();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to submit question");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!authLoading && (!user || user.role !== "instructor")) {
    return (
      <p className="rounded border border-black/10 p-4 text-sm dark:border-white/10">
        <Link href="/login" className="underline">
          Log in
        </Link>{" "}
        as an instructor to view this page.
      </p>
    );
  }

  return (
    <div>
      <h1 className="mb-4 text-xl font-semibold">Instructor dashboard</h1>

      <div className="mb-6 flex gap-2 text-sm">
        <button type="button" onClick={() => setTab("questions")} className={tabClass(tab === "questions")}>
          My Questions
        </button>
        <button type="button" onClick={() => setTab("sessions")} className={tabClass(tab === "sessions")}>
          Sessions
        </button>
      </div>

      {tab === "sessions" ? (
        <p className="text-sm text-black/60 dark:text-white/60">
          Coming soon — scheduling availability and running live interviews
          with learners will live here.
        </p>
      ) : (
        <div className="flex flex-col gap-10">
          <section>
            <h2 className="mb-3 text-sm font-medium">Submit a new question</h2>
            <form
              onSubmit={onSubmit}
              className="flex flex-col gap-3 rounded border border-black/10 p-4 dark:border-white/10"
            >
              <div className="grid gap-3 sm:grid-cols-3">
                <select
                  className="rounded border border-black/15 px-3 py-2 text-sm dark:border-white/15 dark:bg-transparent"
                  value={trackId}
                  onChange={(e) => setTrackId(e.target.value)}
                >
                  {tracks.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
                <select
                  className="rounded border border-black/15 px-3 py-2 text-sm dark:border-white/15 dark:bg-transparent"
                  value={type}
                  onChange={(e) => setType(e.target.value as QuestionType)}
                >
                  {TYPES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
                <select
                  className="rounded border border-black/15 px-3 py-2 text-sm dark:border-white/15 dark:bg-transparent"
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value as QuestionDifficulty)}
                >
                  {DIFFICULTIES.map((d) => (
                    <option key={d.value} value={d.value}>
                      {d.label}
                    </option>
                  ))}
                </select>
              </div>

              <input
                className="rounded border border-black/15 px-3 py-2 text-sm dark:border-white/15 dark:bg-transparent"
                placeholder="Question title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
              <textarea
                className="min-h-24 rounded border border-black/15 px-3 py-2 text-sm dark:border-white/15 dark:bg-transparent"
                placeholder="Question prompt"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                required
              />

              {type === "code" && (
                <>
                  <input
                    className="w-fit rounded border border-black/15 px-3 py-2 text-sm dark:border-white/15 dark:bg-transparent"
                    placeholder="Default language (e.g. javascript)"
                    value={codeLanguage}
                    onChange={(e) => setCodeLanguage(e.target.value)}
                  />
                  <textarea
                    className="min-h-20 rounded border border-black/15 px-3 py-2 text-sm dark:border-white/15 dark:bg-transparent"
                    placeholder="What a strong answer covers (one point per line)"
                    value={idealAnswerPoints}
                    onChange={(e) => setIdealAnswerPoints(e.target.value)}
                  />
                </>
              )}

              {type === "subjective" && (
                <textarea
                  className="min-h-20 rounded border border-black/15 px-3 py-2 text-sm dark:border-white/15 dark:bg-transparent"
                  placeholder="What a strong answer covers (one point per line)"
                  value={idealAnswerPoints}
                  onChange={(e) => setIdealAnswerPoints(e.target.value)}
                />
              )}

              {type === "mcq" && (
                <div className="flex flex-col gap-2">
                  {mcqOptions.map((option, i) => (
                    <label key={i} className="flex items-center gap-2 text-sm">
                      <input
                        type="radio"
                        name="correct-option"
                        checked={mcqCorrectIndex === i}
                        onChange={() => setMcqCorrectIndex(i)}
                      />
                      <input
                        className="flex-1 rounded border border-black/15 px-3 py-2 text-sm dark:border-white/15 dark:bg-transparent"
                        placeholder={`Option ${i + 1}`}
                        value={option}
                        onChange={(e) =>
                          setMcqOptions((opts) =>
                            opts.map((o, idx) => (idx === i ? e.target.value : o)),
                          )
                        }
                      />
                    </label>
                  ))}
                  <p className="text-xs text-black/50 dark:text-white/50">
                    Select the radio next to the correct option.
                  </p>
                  <textarea
                    className="min-h-16 rounded border border-black/15 px-3 py-2 text-sm dark:border-white/15 dark:bg-transparent"
                    placeholder="Explanation shown after answering"
                    value={mcqExplanation}
                    onChange={(e) => setMcqExplanation(e.target.value)}
                  />
                </div>
              )}

              {error && <p className="text-sm text-red-600">{error}</p>}
              {success && <p className="text-sm text-green-600">{success}</p>}
              <button
                type="submit"
                disabled={isSubmitting}
                className="self-start rounded bg-black px-4 py-2 text-sm font-medium text-white disabled:opacity-50 dark:bg-white dark:text-black"
              >
                {isSubmitting ? "Submitting..." : "Submit for review"}
              </button>
            </form>
          </section>

          <section>
            <h2 className="mb-3 text-sm font-medium">My submissions</h2>
            {isLoadingList ? (
              <p className="text-sm text-black/60 dark:text-white/60">Loading...</p>
            ) : myQuestions.length === 0 ? (
              <p className="text-sm text-black/60 dark:text-white/60">
                No submissions yet.
              </p>
            ) : (
              <ul className="flex flex-col gap-2">
                {myQuestions.map((q) => (
                  <li
                    key={q.id}
                    className="rounded border border-black/10 p-3 text-sm dark:border-white/10"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-medium">{q.title}</span>
                      <span
                        className={`rounded px-2 py-0.5 text-xs font-medium capitalize ${STATUS_STYLES[q.status]}`}
                      >
                        {q.status}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-black/50 dark:text-white/50">
                      {q.track.name} &middot; {q.type} &middot; {q.difficulty}
                    </p>
                    {q.status === "rejected" && q.reviewFeedback && (
                      <p className="mt-2 text-sm text-red-600">
                        Feedback: {q.reviewFeedback}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
