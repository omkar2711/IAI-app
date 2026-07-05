"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { ExperienceLevel } from "@interview-ai/shared-types";
import { api, ApiError, type EvaluationPayload } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { InterviewRoom } from "@/components/interview-room";
import { EvaluationResultView } from "@/components/evaluation-result";

const EXPERIENCE_LEVELS: { value: ExperienceLevel; label: string }[] = [
  { value: "fresher", label: "Fresher (0-1 yrs)" },
  { value: "junior", label: "Junior (1-3 yrs)" },
  { value: "mid", label: "Mid-level (3-6 yrs)" },
  { value: "senior", label: "Senior (6+ yrs)" },
];

type Stage =
  | { name: "setup" }
  | {
      name: "in_progress";
      sessionId: string;
      question: string;
      questionNumber: number;
      totalQuestions: number;
      deadlineAt: number;
    }
  | { name: "completed"; evaluation: EvaluationPayload };

export default function InterviewPage() {
  const { token, user, isLoading: authLoading } = useAuth();

  const [role, setRole] = useState("");
  const [experienceLevel, setExperienceLevel] = useState<ExperienceLevel>("fresher");
  const [skills, setSkills] = useState("");
  const [jdText, setJdText] = useState("");
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const [stage, setStage] = useState<Stage>({ name: "setup" });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [speechSupported, setSpeechSupported] = useState(true);

  useEffect(() => {
    const w = window as unknown as {
      SpeechRecognition?: unknown;
      webkitSpeechRecognition?: unknown;
    };
    setSpeechSupported(!!(w.SpeechRecognition || w.webkitSpeechRecognition));
  }, []);

  useEffect(() => {
    return () => {
      cameraStream?.getTracks().forEach((track) => track.stop());
    };
  }, [cameraStream]);

  const onStart = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setError(null);
    setIsSubmitting(true);

    try {
      if (navigator.mediaDevices?.getUserMedia) {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({
            video: true,
          });
          setCameraStream(stream);
        } catch {
          setCameraStream(null);
        }
      }

      const result = await api.startInterview(token, {
        role,
        experienceLevel,
        skills: skills
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        jdText: jdText.trim() || undefined,
      });

      setStage({
        name: "in_progress",
        sessionId: result.sessionId,
        question: result.question,
        questionNumber: result.questionNumber,
        totalQuestions: result.totalQuestions,
        deadlineAt: Date.now() + result.timeLimitMinutes * 60_000,
      });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to start interview");
    } finally {
      setIsSubmitting(false);
    }
  };

  const onSubmitAnswer = async (answerText: string) => {
    if (!token || stage.name !== "in_progress") return;
    setError(null);
    setIsSubmitting(true);

    try {
      const result = await api.submitInterviewAnswer(
        token,
        stage.sessionId,
        answerText,
      );

      if (result.done) {
        cameraStream?.getTracks().forEach((track) => track.stop());
        setCameraStream(null);
        setStage({ name: "completed", evaluation: result.evaluation });
      } else {
        setStage({
          ...stage,
          question: result.question,
          questionNumber: result.questionNumber,
        });
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to submit answer");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!authLoading && !user) {
    return (
      <p className="rounded border border-black/10 p-4 text-sm dark:border-white/10">
        <Link href="/login" className="underline">
          Log in
        </Link>{" "}
        to start a mock interview.
      </p>
    );
  }

  if (!speechSupported) {
    return (
      <p className="rounded border border-black/10 p-4 text-sm dark:border-white/10">
        This interview is answered entirely by voice and requires a browser
        with speech recognition support — please use Chrome or Edge to
        continue.
      </p>
    );
  }

  if (stage.name === "completed") {
    return (
      <div>
        <h1 className="mb-2 text-xl font-semibold">Interview complete</h1>
        <EvaluationResultView
          evaluation={stage.evaluation}
          title="Interview results"
        />
      </div>
    );
  }

  if (stage.name === "in_progress") {
    return (
      <InterviewRoom
        question={stage.question}
        questionNumber={stage.questionNumber}
        totalQuestions={stage.totalQuestions}
        deadlineAt={stage.deadlineAt}
        cameraStream={cameraStream}
        isSubmitting={isSubmitting}
        error={error}
        token={token}
        onSubmitAnswer={onSubmitAnswer}
      />
    );
  }

  return (
    <div className="mx-auto max-w-sm">
      <h1 className="mb-2 text-xl font-semibold">AI mock interview</h1>
      <p className="mb-6 text-sm text-black/60 dark:text-white/60">
        Tell us the role you&rsquo;re interviewing for. The AI will ask an
        intro question, then adapt technical and behavioral questions to your
        role — up to 10 questions or 15 minutes.
      </p>
      <form onSubmit={onStart} className="flex flex-col gap-4">
        <label className="flex flex-col gap-1 text-sm">
          Role
          <input
            className="rounded border border-black/15 px-3 py-2 dark:border-white/15 dark:bg-transparent"
            placeholder="e.g. Backend Engineer"
            value={role}
            onChange={(e) => setRole(e.target.value)}
            required
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Experience level
          <select
            className="rounded border border-black/15 px-3 py-2 dark:border-white/15 dark:bg-transparent"
            value={experienceLevel}
            onChange={(e) => setExperienceLevel(e.target.value as ExperienceLevel)}
          >
            {EXPERIENCE_LEVELS.map((lvl) => (
              <option key={lvl.value} value={lvl.value}>
                {lvl.label}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Skills (comma-separated, optional)
          <input
            className="rounded border border-black/15 px-3 py-2 dark:border-white/15 dark:bg-transparent"
            placeholder="e.g. Node.js, PostgreSQL, system design"
            value={skills}
            onChange={(e) => setSkills(e.target.value)}
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Job description (optional)
          <textarea
            className="min-h-24 rounded border border-black/15 px-3 py-2 dark:border-white/15 dark:bg-transparent"
            value={jdText}
            onChange={(e) => setJdText(e.target.value)}
          />
        </label>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button
          type="submit"
          disabled={isSubmitting}
          className="rounded bg-black px-4 py-2 text-sm font-medium text-white disabled:opacity-50 dark:bg-white dark:text-black"
        >
          {isSubmitting ? "Starting..." : "Enable camera & start"}
        </button>
      </form>
    </div>
  );
}
