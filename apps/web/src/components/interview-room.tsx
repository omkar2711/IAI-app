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

function CameraIcon({ off }: { off?: boolean }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="2" y="6" width="14" height="12" rx="2" />
      <path d="M16 10l6-3v10l-6-3" />
      {off && <path d="M2 2l20 20" />}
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

const AVATAR_URL =
  "https://api.dicebear.com/9.x/personas/svg?seed=interview-ai-coach&backgroundColor=2563eb&backgroundType=solid";

export function InterviewRoom({
  question,
  questionNumber,
  totalQuestions,
  deadlineAt,
  cameraStream,
  isSubmitting,
  error,
  token,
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
  onSubmitAnswer: (answerText: string) => void;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [transcript, setTranscript] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [cameraEnabled, setCameraEnabled] = useState(true);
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

  const speakWithBrowserVoice = async () => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const utterance = new SpeechSynthesisUtterance(question);
    utterance.voice = pickBestVoice(await getVoicesAsync()) ?? null;
    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    window.speechSynthesis.speak(utterance);
  };

  const speakQuestion = async () => {
    stopSpeaking();

    if (!token) {
      await speakWithBrowserVoice();
      return;
    }

    try {
      const audioBlob = await api.synthesizeSpeech(token, question);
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
      // ElevenLabs not configured or the request failed — fall back to the
      // browser's own speech synthesis so the interview still works.
      await speakWithBrowserVoice();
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

  const toggleCamera = () => {
    cameraStream?.getVideoTracks().forEach((track) => {
      track.enabled = !track.enabled;
    });
    setCameraEnabled((prev) => !prev);
  };

  const onSubmit = () => {
    recognitionRef.current?.stop();
    setIsListening(false);
    onSubmitAnswer(transcript.trim());
  };

  return (
    <div className="rounded-xl bg-neutral-900 p-4 text-white">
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
              className={`h-20 w-20 overflow-hidden rounded-full bg-blue-600 transition-shadow ${
                isSpeaking ? "shadow-[0_0_0_6px_rgba(96,165,250,0.5)]" : ""
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={AVATAR_URL} alt="AI interviewer avatar" className="h-full w-full" />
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
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent p-3 pt-8">
            <p className="text-sm leading-snug">{question}</p>
            <button
              type="button"
              onClick={speakQuestion}
              className="mt-1 text-xs text-white/60 underline"
            >
              Replay question
            </button>
          </div>
        </div>

        <div className="relative aspect-video overflow-hidden rounded-lg bg-neutral-800">
          {cameraStream && cameraEnabled ? (
            <video
              ref={videoRef}
              autoPlay
              muted
              playsInline
              className="h-full w-full -scale-x-100 object-cover"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-white/50">
              {cameraStream ? "Camera off" : "Camera unavailable"}
            </div>
          )}
          <span className="absolute left-3 top-3 rounded bg-black/50 px-2 py-1 text-xs">You</span>
          {isListening && (
            <span className="absolute right-3 top-3 flex items-center gap-1 rounded bg-red-600 px-2 py-1 text-xs">
              <MicIcon /> Recording
            </span>
          )}
          {transcript && (
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent p-3 pt-8">
              <p className="text-sm italic text-white/90">{transcript}</p>
            </div>
          )}
        </div>
      </div>

      {!speechSupported && (
        <p className="mt-4 text-center text-sm text-red-400">
          Speech recognition isn&rsquo;t supported in this browser.
        </p>
      )}

      <div className="mt-4 flex items-center justify-center gap-3">
        <button
          type="button"
          onClick={toggleCamera}
          disabled={!cameraStream}
          className={`flex h-11 w-11 items-center justify-center rounded-full disabled:opacity-30 ${
            cameraEnabled ? "bg-white/10 hover:bg-white/20" : "bg-red-600"
          }`}
          aria-label={cameraEnabled ? "Turn camera off" : "Turn camera on"}
        >
          <CameraIcon off={!cameraEnabled} />
        </button>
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
      </div>

      {(error || micError) && (
        <p className="mt-3 text-center text-sm text-red-400">{error ?? micError}</p>
      )}
    </div>
  );
}
