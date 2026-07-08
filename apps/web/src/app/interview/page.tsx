"use client";

import { useEffect, useRef, useState } from "react";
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

// Mirror the backend interview rules (see interviews.service.ts) so a resumed
// session can rebuild its state without an extra round-trip.
const TOTAL_QUESTIONS = 10;
const TIME_LIMIT_MINUTES = 15;
const ACTIVE_SESSION_KEY = "interview_ai_active_session";
const CAMERA_REQUIRED_MSG =
  "Camera access is required for this interview. Please allow your camera and try again.";

interface StoredSession {
  sessionId: string;
  deadlineAt: number;
  totalQuestions: number;
}

function saveActiveSession(s: StoredSession) {
  localStorage.setItem(ACTIVE_SESSION_KEY, JSON.stringify(s));
}
function clearActiveSession() {
  localStorage.removeItem(ACTIVE_SESSION_KEY);
}
function readActiveSession(): StoredSession | null {
  try {
    const raw = localStorage.getItem(ACTIVE_SESSION_KEY);
    return raw ? (JSON.parse(raw) as StoredSession) : null;
  } catch {
    return null;
  }
}

// Camera is mandatory — returns the stream, or null if the candidate blocked it.
async function requestCamera(): Promise<MediaStream | null> {
  if (!navigator.mediaDevices?.getUserMedia) return null;
  try {
    return await navigator.mediaDevices.getUserMedia({ video: true });
  } catch {
    return null;
  }
}

interface InProgress {
  sessionId: string;
  question: string;
  questionNumber: number;
  totalQuestions: number;
  deadlineAt: number;
}

type Stage =
  | { name: "setup" }
  | ({ name: "in_progress" } & InProgress)
  | { name: "completed"; evaluation: EvaluationPayload };

export default function InterviewPage() {
  const { token, user, isLoading: authLoading } = useAuth();
  const pageRef = useRef<HTMLDivElement | null>(null);

  const [role, setRole] = useState("");
  const [experienceLevel, setExperienceLevel] = useState<ExperienceLevel>("fresher");
  const [skills, setSkills] = useState("");
  const [jdText, setJdText] = useState("");
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const [stage, setStage] = useState<Stage>({ name: "setup" });
  const [showModal, setShowModal] = useState(false);
  const [pendingResume, setPendingResume] = useState<InProgress | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [speechSupported, setSpeechSupported] = useState(true);
  const [isResuming, setIsResuming] = useState(true);
  const resumeAttempted = useRef(false);

  useEffect(() => {
    const w = window as unknown as {
      SpeechRecognition?: unknown;
      webkitSpeechRecognition?: unknown;
    };
    setSpeechSupported(!!(w.SpeechRecognition || w.webkitSpeechRecognition));
  }, []);

  useEffect(() => {
    const onChange = () => setIsFullscreen(document.fullscreenElement != null);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  const enterFullscreen = () => {
    if (!document.fullscreenElement) {
      pageRef.current?.requestFullscreen().catch(() => {});
    }
  };
  const toggleFullscreen = () => {
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else {
      enterFullscreen();
    }
  };

  // Resume an in-progress session after a refresh, so reloading the page (or an
  // accidental navigation) doesn't drop the candidate out of an active
  // interview. We surface a "resume" prompt rather than jumping straight in,
  // because re-entering full screen and re-acquiring the camera both need a
  // fresh user gesture.
  useEffect(() => {
    if (authLoading || resumeAttempted.current) return;
    resumeAttempted.current = true;

    const stored = token ? readActiveSession() : null;
    if (!token || !stored) {
      setIsResuming(false);
      return;
    }

    (async () => {
      try {
        const session = await api.getInterview(token, stored.sessionId);
        if (session.status === "in_progress") {
          const pending = session.turns.find((t) => t.answerText === null);
          if (pending) {
            setPendingResume({
              sessionId: session.id,
              question: pending.question,
              questionNumber: pending.turnNumber,
              totalQuestions: stored.totalQuestions || TOTAL_QUESTIONS,
              deadlineAt: stored.deadlineAt,
            });
          } else {
            clearActiveSession();
          }
        } else if (session.status === "completed" && session.evaluation) {
          clearActiveSession();
          setStage({ name: "completed", evaluation: session.evaluation });
        } else {
          clearActiveSession();
        }
      } catch (err) {
        // Only forget the session if it's genuinely gone (404) or not ours
        // (403). A transient error (server/DB hiccup, network) must NOT drop
        // the candidate — they can refresh again once it recovers.
        if (err instanceof ApiError && (err.status === 404 || err.status === 403)) {
          clearActiveSession();
        }
      } finally {
        setIsResuming(false);
      }
    })();
  }, [authLoading, token]);

  useEffect(() => {
    return () => {
      cameraStream?.getTracks().forEach((track) => track.stop());
    };
  }, [cameraStream]);

  // Opens the strict-instructions modal; nothing starts until the candidate
  // acknowledges it.
  const onStart = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setShowModal(true);
  };

  // Triggered by the modal's acknowledge button — a real user gesture, so we
  // can enter full screen and prompt for the camera here.
  const beginInterview = async () => {
    if (!token) return;
    setError(null);
    setIsSubmitting(true);

    enterFullscreen();
    const stream = await requestCamera();
    if (!stream) {
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      setError(CAMERA_REQUIRED_MSG);
      setIsSubmitting(false);
      return;
    }
    setCameraStream(stream);

    try {
      const result = await api.startInterview(token, {
        role,
        experienceLevel,
        skills: skills
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        jdText: jdText.trim() || undefined,
      });

      const deadlineAt = Date.now() + result.timeLimitMinutes * 60_000;
      saveActiveSession({
        sessionId: result.sessionId,
        deadlineAt,
        totalQuestions: result.totalQuestions,
      });

      setShowModal(false);
      setStage({
        name: "in_progress",
        sessionId: result.sessionId,
        question: result.question,
        questionNumber: result.questionNumber,
        totalQuestions: result.totalQuestions,
        deadlineAt,
      });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to start interview");
    } finally {
      setIsSubmitting(false);
    }
  };

  const resumeInterview = async () => {
    if (!pendingResume) return;
    setError(null);
    setIsSubmitting(true);

    enterFullscreen();
    const stream = await requestCamera();
    if (!stream) {
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      setError(CAMERA_REQUIRED_MSG);
      setIsSubmitting(false);
      return;
    }
    setCameraStream(stream);
    setStage({ name: "in_progress", ...pendingResume });
    setPendingResume(null);
    setIsSubmitting(false);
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
        clearActiveSession();
        if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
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

  if (authLoading || isResuming) {
    return <p className="text-sm text-black/60 dark:text-white/60">Loading...</p>;
  }

  if (!user) {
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

  return (
    <div ref={pageRef} className={isFullscreen ? "h-full bg-neutral-900" : ""}>
      {stage.name === "completed" ? (
        <div>
          <h1 className="mb-2 text-xl font-semibold">Interview complete</h1>
          <EvaluationResultView
            evaluation={stage.evaluation}
            title="Interview results"
          />
        </div>
      ) : stage.name === "in_progress" ? (
        <InterviewRoom
          question={stage.question}
          questionNumber={stage.questionNumber}
          totalQuestions={stage.totalQuestions}
          deadlineAt={stage.deadlineAt}
          cameraStream={cameraStream}
          isSubmitting={isSubmitting}
          error={error}
          token={token}
          isFullscreen={isFullscreen}
          onToggleFullscreen={toggleFullscreen}
          onSubmitAnswer={onSubmitAnswer}
        />
      ) : pendingResume ? (
        <div className="mx-auto max-w-md">
          <h1 className="mb-2 text-xl font-semibold">Resume your interview</h1>
          <p className="mb-6 text-sm text-black/60 dark:text-white/60">
            You have an interview in progress (question {pendingResume.questionNumber}).
            It will continue in full screen with your camera on.
          </p>
          {error && <p className="mb-3 text-sm text-red-600">{error}</p>}
          <button
            type="button"
            onClick={resumeInterview}
            disabled={isSubmitting}
            className="rounded bg-black px-4 py-2 text-sm font-medium text-white disabled:opacity-50 dark:bg-white dark:text-black"
          >
            {isSubmitting ? "Resuming..." : "Resume interview"}
          </button>
        </div>
      ) : (
        <div className="mx-auto max-w-md">
          <h1 className="mb-2 text-xl font-semibold">AI mock interview</h1>
          <p className="mb-6 text-sm text-black/60 dark:text-white/60">
            Tell us the role you&rsquo;re interviewing for. The AI will ask an
            intro question, then adapt technical and behavioral questions to
            your role.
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
            <button
              type="submit"
              className="rounded bg-black px-4 py-2 text-sm font-medium text-white dark:bg-white dark:text-black"
            >
              Continue
            </button>
          </form>
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-6 text-black shadow-xl dark:bg-neutral-900 dark:text-white">
            <h2 className="mb-3 text-lg font-semibold">Before you begin — please read</h2>
            <ul className="flex list-disc flex-col gap-2 pl-5 text-sm text-black/75 dark:text-white/75">
              <li>
                Your <span className="font-medium">camera and microphone are required</span> and
                must stay on for the entire interview.
              </li>
              <li>
                The interview runs in <span className="font-medium">full screen</span>. Leaving
                full screen pauses it until you return.
              </li>
              <li>
                Answer every question <span className="font-medium">honestly, in your own words,
                out loud</span>. Do not use notes, other people, or any external help.
              </li>
              <li>
                You&rsquo;ll be asked up to <span className="font-medium">{TOTAL_QUESTIONS} questions</span> or
                until <span className="font-medium">{TIME_LIMIT_MINUTES} minutes</span> pass, whichever comes first.
              </li>
              <li>Click the mic, speak your answer, then submit. Find a quiet spot.</li>
            </ul>
            <p className="mt-3 text-sm font-medium">
              By starting, you agree to answer sincerely and without cheating.
            </p>
            {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowModal(false);
                  setError(null);
                }}
                disabled={isSubmitting}
                className="rounded border border-black/15 px-4 py-2 text-sm dark:border-white/20"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={beginInterview}
                disabled={isSubmitting}
                className="rounded bg-black px-4 py-2 text-sm font-medium text-white disabled:opacity-50 dark:bg-white dark:text-black"
              >
                {isSubmitting ? "Starting..." : "I understand — start"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
