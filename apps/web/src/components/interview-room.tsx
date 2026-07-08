"use client";

import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";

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
  onerror: (() => void) | null;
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

const PREFERRED_VOICE_NAMES = [
  "Google US English",
  "Samantha",
  "Microsoft Aria Online (Natural)",
  "Microsoft Guy Online (Natural)",
  "Microsoft Jenny Online (Natural)",
];

function getVoicesAsync(): Promise<SpeechSynthesisVoice[]> {
  return new Promise((resolve) => {
    const existing = window.speechSynthesis.getVoices();
    if (existing.length > 0) {
      resolve(existing);
      return;
    }
    const onVoicesChanged = () => {
      window.speechSynthesis.removeEventListener("voiceschanged", onVoicesChanged);
      resolve(window.speechSynthesis.getVoices());
    };
    window.speechSynthesis.addEventListener("voiceschanged", onVoicesChanged);
    setTimeout(() => resolve(window.speechSynthesis.getVoices()), 500);
  });
}

function pickBestVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | undefined {
  for (const name of PREFERRED_VOICE_NAMES) {
    const match = voices.find((v) => v.name.includes(name));
    if (match) return match;
  }
  return voices.find((v) => v.lang?.startsWith("en")) ?? voices[0];
}

function formatTime(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

function MicIcon({ off }: { off?: boolean }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M12 15a3 3 0 0 0 3-3V6a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3Z" />
      <path d="M19 11a7 7 0 0 1-14 0" />
      <path d="M12 18v3" />
      {off && <path d="M4 4l16 16" />}
    </svg>
  );
}

function SpeakerIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M3 9v6h4l5 5V4L7 9H3Z" />
      <path d="M16 8a5 5 0 0 1 0 8" />
    </svg>
  );
}

function FullscreenIcon({ active }: { active?: boolean }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      {active ? (
        <path d="M9 3v3a3 3 0 0 1-3 3H3M21 9h-3a3 3 0 0 1-3-3V3M3 15h3a3 3 0 0 1 3 3v3M15 21v-3a3 3 0 0 1 3-3h3" />
      ) : (
        <path d="M3 9V4a1 1 0 0 1 1-1h5M21 9V4a1 1 0 0 0-1-1h-5M3 15v5a1 1 0 0 0 1 1h5M21 15v5a1 1 0 0 1-1 1h-5" />
      )}
    </svg>
  );
}

// A real professional headshot (photos of consenting people, served free by
// randomuser.me) for a human-looking interviewer, matched to the "Sarah" voice.
const AVATAR_URL = "https://randomuser.me/api/portraits/women/44.jpg";

export function InterviewRoom({
  question,
  questionNumber,
  totalQuestions,
  deadlineAt,
  cameraStream,
  isSubmitting,
  error,
  token,
  isFullscreen,
  onToggleFullscreen,
  onSubmitAnswer,
}: {
  question: string;
  questionNumber: number;
  totalQuestions: number;
  deadlineAt: number;
  cameraStream: MediaStream | null;
  isSubmitting: boolean;
  error: string | null;
  token: string | null;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  onSubmitAnswer: (answerText: string) => void;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const speakSeqRef = useRef(0);
  const [transcript, setTranscript] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [remainingMs, setRemainingMs] = useState(deadlineAt - Date.now());
  const [micError, setMicError] = useState<string | null>(null);
  const speechSupported = getSpeechRecognitionCtor() !== null;

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.srcObject = cameraStream;
    }
  }, [cameraStream]);

  const stopSpeaking = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    window.speechSynthesis?.cancel();
    setIsSpeaking(false);
  };

  const speakWithBrowserVoice = async (seq: number) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const voice = pickBestVoice(await getVoicesAsync()) ?? null;
    // A newer speak request started while we were resolving voices — abandon
    // this one so we never end up with two voices talking over each other.
    if (seq !== speakSeqRef.current) return;
    const utterance = new SpeechSynthesisUtterance(question);
    utterance.voice = voice;
    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    window.speechSynthesis.speak(utterance);
  };

  const speakQuestion = async () => {
    // Bump the sequence so any in-flight synthesis from a previous call (e.g.
    // React StrictMode's double effect-invoke in dev, or a rapid question
    // change) is invalidated and won't play once it resolves.
    const seq = ++speakSeqRef.current;
    stopSpeaking();

    if (!token) {
      await speakWithBrowserVoice(seq);
      return;
    }

    try {
      const audioBlob = await api.synthesizeSpeech(token, question);
      if (seq !== speakSeqRef.current) return; // superseded — don't play
      const url = URL.createObjectURL(audioBlob);
      const audio = new Audio(url);
      audioRef.current = audio;
      audio.onplay = () => setIsSpeaking(true);
      audio.onended = () => {
        setIsSpeaking(false);
        URL.revokeObjectURL(url);
      };
      audio.onerror = () => {
        setIsSpeaking(false);
        URL.revokeObjectURL(url);
      };
      await audio.play();
    } catch {
      if (seq !== speakSeqRef.current) return;
      // ElevenLabs not configured / credit limit reached / request failed —
      // fall back to the browser's own speech synthesis so the interview
      // keeps working seamlessly.
      await speakWithBrowserVoice(seq);
    }
  };

  useEffect(() => {
    setTranscript("");
    setMicError(null);
    speakQuestion();
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
      stopSpeaking();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggleListening = () => {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor || isSpeaking) return;

    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    setMicError(null);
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
        setTranscript((prev) => `${prev} ${finalTranscript}`.trim());
      }
    };
    recognition.onend = () => setIsListening(false);
    recognition.onerror = () => {
      setIsListening(false);
      setMicError("Microphone access failed — check your browser's mic permissions.");
    };
    recognitionRef.current = recognition;
    recognition.start();
    setIsListening(true);
  };

  const onSubmit = () => {
    recognitionRef.current?.stop();
    setIsListening(false);
    onSubmitAnswer(transcript.trim());
  };

  return (
    <div
      className={`relative bg-neutral-900 p-4 text-white ${
        isFullscreen ? "flex h-full flex-col justify-center" : "rounded-xl"
      }`}
    >
      <div className="mb-4 flex items-center justify-between text-sm text-white/70">
        <span>
          Question {questionNumber} / {totalQuestions}
        </span>
        <span>{formatTime(remainingMs)} remaining</span>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="relative aspect-video overflow-hidden rounded-lg bg-neutral-800">
          <div className="flex h-full items-center justify-center">
            <div
              className={`h-24 w-24 overflow-hidden rounded-full bg-blue-600 transition-shadow ${
                isSpeaking ? "shadow-[0_0_0_6px_rgba(96,165,250,0.5)]" : ""
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={AVATAR_URL} alt="AI interviewer avatar" className="h-full w-full object-cover" />
            </div>
          </div>
          <span className="absolute left-3 top-3 rounded bg-black/50 px-2 py-1 text-xs">
            AI Interviewer
          </span>
          {isSpeaking && (
            <span className="absolute right-3 top-3 flex items-center gap-1 rounded bg-black/50 px-2 py-1 text-xs">
              <SpeakerIcon /> Speaking
            </span>
          )}
        </div>

        <div className="relative aspect-video overflow-hidden rounded-lg bg-neutral-800">
          {cameraStream ? (
            <video
              ref={videoRef}
              autoPlay
              muted
              playsInline
              className="h-full w-full -scale-x-100 object-cover"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-white/50">
              Camera unavailable
            </div>
          )}
          <span className="absolute left-3 top-3 rounded bg-black/50 px-2 py-1 text-xs">You</span>
          {isListening && (
            <span className="absolute right-3 top-3 flex items-center gap-1 rounded bg-red-600 px-2 py-1 text-xs">
              <MicIcon /> Recording
            </span>
          )}
        </div>
      </div>

      {/* The current question, and — in its own block — the live transcript, so
          the two never overlap the video feeds. */}
      <div className="mt-3 rounded-lg bg-neutral-800 p-3">
        <p className="text-xs uppercase tracking-wide text-white/40">Question</p>
        <p className="mt-1 text-sm leading-snug">{question}</p>
        <button
          type="button"
          onClick={speakQuestion}
          className="mt-1 text-xs text-white/60 underline"
        >
          Replay question
        </button>
      </div>

      <div className="mt-3 min-h-16 rounded-lg border border-white/10 bg-neutral-800 p-3">
        <p className="text-xs uppercase tracking-wide text-white/40">
          Your answer {isListening && <span className="text-red-400">· recording</span>}
        </p>
        {transcript ? (
          <p className="mt-1 text-sm leading-relaxed text-white/90">{transcript}</p>
        ) : (
          <p className="mt-1 text-sm italic text-white/40">
            Click the mic below and speak your answer — it will appear here.
          </p>
        )}
      </div>

      {!speechSupported && (
        <p className="mt-4 text-center text-sm text-red-400">
          Speech recognition isn&rsquo;t supported in this browser.
        </p>
      )}

      <div className="mt-4 flex items-center justify-center gap-3">
        <button
          type="button"
          onClick={toggleListening}
          disabled={!speechSupported || isSpeaking}
          className={`flex h-11 w-11 items-center justify-center rounded-full disabled:opacity-30 ${
            isListening ? "bg-red-600" : "bg-white/10 hover:bg-white/20"
          }`}
          aria-label={isListening ? "Stop microphone" : "Start microphone"}
        >
          <MicIcon off={!isListening} />
        </button>
        <button
          type="button"
          onClick={onSubmit}
          disabled={isSubmitting || transcript.trim().length === 0}
          className="rounded-full bg-white px-6 py-2.5 text-sm font-medium text-black disabled:opacity-30"
        >
          {isSubmitting ? "Submitting..." : "Submit answer"}
        </button>
        <button
          type="button"
          onClick={onToggleFullscreen}
          className="flex h-11 w-11 items-center justify-center rounded-full bg-white/10 hover:bg-white/20"
          aria-label={isFullscreen ? "Exit full screen" : "Enter full screen"}
        >
          <FullscreenIcon active={isFullscreen} />
        </button>
      </div>

      {(error || micError) && (
        <p className="mt-3 text-center text-sm text-red-400">{error ?? micError}</p>
      )}

      {/* Anti-cheat gate: leaving full screen covers the interview until the
          candidate returns, so they can't quietly reference other windows. */}
      {!isFullscreen && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-4 rounded-xl bg-neutral-950/95 p-6 text-center">
          <p className="max-w-sm text-sm text-white/80">
            You&rsquo;ve left full screen. To keep the interview fair, please
            return to full screen to continue.
          </p>
          <button
            type="button"
            onClick={onToggleFullscreen}
            className="rounded-full bg-white px-6 py-2.5 text-sm font-medium text-black"
          >
            Return to full screen
          </button>
        </div>
      )}
    </div>
  );
}
