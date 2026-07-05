"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import type { QuestionType } from "@interview-ai/shared-types";
import { api, ApiError, type SubmissionWithEvaluation } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { EvaluationResultView } from "@/components/evaluation-result";
import { CodeAnswerEditor } from "@/components/code-answer-editor";
import { McqAnswer } from "@/components/mcq-answer";

interface QuestionDetail {
  id: string;
  title: string;
  prompt: string;
  type: QuestionType;
  difficulty: string;
  codeLanguage: string | null;
  mcqOptions: string[];
  track: { slug: string; name: string };
}

const TYPE_LABELS: Record<QuestionType, string> = {
  code: "Code",
  mcq: "Multiple choice",
  subjective: "Written",
};

export default function PracticeQuestionPage({
  params,
}: {
  params: Promise<{ trackSlug: string; questionId: string }>;
}) {
  const { trackSlug, questionId } = use(params);
  const { token, user, isLoading: authLoading } = useAuth();

  const [question, setQuestion] = useState<QuestionDetail | null>(null);
  const [answerText, setAnswerText] = useState("");
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [submission, setSubmission] = useState<SubmissionWithEvaluation | null>(
    null,
  );
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    api
      .getQuestion(questionId)
      .then(setQuestion)
      .catch((err) =>
        setLoadError(err instanceof ApiError ? err.message : "Failed to load question"),
      );
  }, [questionId]);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !question) return;
    setError(null);
    setIsSubmitting(true);
    try {
      const result = await api.submitAnswer(token, {
        questionId,
        answerText: question.type === "mcq" ? undefined : answerText,
        selectedOption: question.type === "mcq" ? selectedOption ?? undefined : undefined,
      });
      setSubmission(result);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Evaluation failed. Check that the API has a valid LLM key configured.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loadError) return <p className="text-sm text-red-600">{loadError}</p>;
  if (!question) return <p className="text-sm text-black/60 dark:text-white/60">Loading...</p>;

  const canSubmit =
    question.type === "mcq" ? selectedOption !== null : answerText.trim().length > 0;

  return (
    <div>
      <Link href={`/practice/${trackSlug}`} className="text-sm underline">
        &larr; Back to {question.track.name}
      </Link>
      <h1 className="mt-3 mb-1 text-xl font-semibold">{question.title}</h1>
      <p className="mb-4 text-sm text-black/50 dark:text-white/50">
        {TYPE_LABELS[question.type]} &middot; {question.difficulty}
      </p>
      <p className="mb-6 whitespace-pre-wrap text-sm leading-relaxed">
        {question.prompt}
      </p>

      {!authLoading && !user && (
        <p className="rounded border border-black/10 p-4 text-sm dark:border-white/10">
          <Link href="/login" className="underline">
            Log in
          </Link>{" "}
          to submit an answer and get AI feedback.
        </p>
      )}

      {user && !submission && (
        <form onSubmit={onSubmit} className="flex flex-col gap-3">
          {question.type === "code" && (
            <CodeAnswerEditor
              value={answerText}
              onChange={setAnswerText}
              defaultLanguage={question.codeLanguage ?? "javascript"}
            />
          )}
          {question.type === "mcq" && (
            <McqAnswer
              options={question.mcqOptions}
              selected={selectedOption}
              onSelect={setSelectedOption}
            />
          )}
          {question.type === "subjective" && (
            <textarea
              className="min-h-40 rounded border border-black/15 px-3 py-2 text-sm dark:border-white/15 dark:bg-transparent"
              placeholder="Write your answer here..."
              value={answerText}
              onChange={(e) => setAnswerText(e.target.value)}
              minLength={10}
              required
            />
          )}

          {error && <p className="text-sm text-red-600">{error}</p>}
          <button
            type="submit"
            disabled={isSubmitting || !canSubmit}
            className="self-start rounded bg-black px-4 py-2 text-sm font-medium text-white disabled:opacity-50 dark:bg-white dark:text-black"
          >
            {isSubmitting ? "Scoring your answer..." : "Submit answer"}
          </button>
        </form>
      )}

      {submission?.evaluation && (
        <>
          <EvaluationResultView evaluation={submission.evaluation} />
          {submission.idealAnswerPoints.length > 0 && (
            <div className="mt-6 rounded border border-black/10 p-4 dark:border-white/10">
              <h3 className="mb-2 text-sm font-medium">
                What a strong answer covers
              </h3>
              <ul className="list-inside list-disc text-sm text-black/70 dark:text-white/70">
                {submission.idealAnswerPoints.map((point, i) => (
                  <li key={i}>{point}</li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
    </div>
  );
}
