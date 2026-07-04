"use client";

import { useEffect, useRef, useState } from "react";

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: { transcript: string };
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

function getSpeechRecognitionCtor(): (new () => SpeechRecognitionLike) | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionLike;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

function formatTime(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

export function InterviewRoom({
  question,
  questionNumber,
  totalQuestions,
  deadlineAt,
  cameraStream,
  isSubmitting,
  error,
  onSubmitAnswer,
}: {
  question: string;
  questionNumber: number;
  totalQuestions: number;
  deadlineAt: number;
  cameraStream: MediaStream | null;
  isSubmitting: boolean;
  error: string | null;
  onSubmitAnswer: (answerText: string) => void;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const [answerText, setAnswerText] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [remainingMs, setRemainingMs] = useState(deadlineAt - Date.now());
  const speechSupported = getSpeechRecognitionCtor() !== null;

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.srcObject = cameraStream;
    }
  }, [cameraStream]);

  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(question);
    window.speechSynthesis.speak(utterance);
    setAnswerText("");
  }, [question]);

  useEffect(() => {
    const interval = setInterval(() => {
      setRemainingMs(deadlineAt - Date.now());
    }, 1000);
    return () => clearInterval(interval);
  }, [deadlineAt]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
      window.speechSynthesis?.cancel();
    };
  }, []);

  const toggleListening = () => {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) return;

    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const recognition = new Ctor();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.onresult = (event) => {
      let finalTranscript = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        if (result.isFinal) {
          finalTranscript += result[0].transcript + " ";
        }
      }
      if (finalTranscript) {
        setAnswerText((prev) => `${prev} ${finalTranscript}`.trim());
      }
    };
    recognition.onend = () => setIsListening(false);
    recognitionRef.current = recognition;
    recognition.start();
    setIsListening(true);
  };

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    recognitionRef.current?.stop();
    setIsListening(false);
    onSubmitAnswer(answerText);
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between text-sm text-black/60 dark:text-white/60">
        <span>
          Question {questionNumber} / {totalQuestions}
        </span>
        <span>{formatTime(remainingMs)} remaining</span>
      </div>

      <div className="aspect-video w-full overflow-hidden rounded bg-black/10 dark:bg-white/10">
        {cameraStream ? (
          <video
            ref={videoRef}
            autoPlay
            muted
            playsInline
            className="h-full w-full -scale-x-100 object-cover"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-black/50 dark:text-white/50">
            Camera unavailable — continuing without video
          </div>
        )}
      </div>

      <p className="text-lg font-medium">{question}</p>

      <form onSubmit={onSubmit} className="flex flex-col gap-3">
        <textarea
          className="min-h-32 rounded border border-black/15 px-3 py-2 text-sm dark:border-white/15 dark:bg-transparent"
          placeholder={
            speechSupported
              ? "Speak your answer, or type it here..."
              : "Type your answer here..."
          }
          value={answerText}
          onChange={(e) => setAnswerText(e.target.value)}
          required
        />
        <div className="flex items-center gap-3">
          {speechSupported && (
            <button
              type="button"
              onClick={toggleListening}
              className={`rounded border px-3 py-2 text-sm font-medium ${
                isListening
                  ? "border-red-600 text-red-600"
                  : "border-black/15 dark:border-white/15"
              }`}
            >
              {isListening ? "Stop mic" : "Start mic"}
            </button>
          )}
          <button
            type="submit"
            disabled={isSubmitting || answerText.trim().length === 0}
            className="rounded bg-black px-4 py-2 text-sm font-medium text-white disabled:opacity-50 dark:bg-white dark:text-black"
          >
            {isSubmitting ? "Submitting..." : "Submit answer"}
          </button>
        </div>
        {error && <p className="text-sm text-red-600">{error}</p>}
      </form>
    </div>
  );
}
