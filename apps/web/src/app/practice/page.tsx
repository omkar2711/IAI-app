"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { TrackGroup } from "@interview-ai/shared-types";
import { api, ApiError, type SubmissionProgress, type Track } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";

const GROUP_LABELS: Record<TrackGroup, string> = {
  full_stack: "Full stack development",
  dsa: "DSA",
  data_science: "Data science",
  aptitude: "Aptitude & puzzles",
  general: "General",
};

const GROUP_ORDER: TrackGroup[] = ["full_stack", "dsa", "data_science", "aptitude", "general"];

export default function PracticePage() {
  const { token } = useAuth();
  const [tracks, setTracks] = useState<Track[]>([]);
  const [progress, setProgress] = useState<SubmissionProgress | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    api
      .listTracks()
      .then(setTracks)
      .catch((err) =>
        setError(err instanceof ApiError ? err.message : "Failed to load tracks"),
      )
      .finally(() => setIsLoading(false));
  }, []);

  useEffect(() => {
    if (!token) return;
    api.getProgress(token).then(setProgress).catch(() => {});
  }, [token]);

  if (isLoading) {
    return <p className="text-sm text-black/60 dark:text-white/60">Loading...</p>;
  }
  if (error) {
    return <p className="text-sm text-red-600">{error}</p>;
  }

  return (
    <div className="flex flex-col gap-10">
      <div>
        <h1 className="mb-2 text-xl font-semibold">Practice</h1>
        <p className="text-sm text-black/60 dark:text-white/60">
          Pick a track to start practicing — each mixes coding, multiple-choice,
          and written questions, scored with AI feedback.
        </p>
      </div>

      {GROUP_ORDER.map((group) => {
        const groupTracks = tracks.filter((t) => t.group === group);
        if (groupTracks.length === 0) return null;

        return (
          <div key={group}>
            <h2 className="mb-3 text-sm font-medium uppercase tracking-wide text-black/50 dark:text-white/50">
              {GROUP_LABELS[group]}
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {groupTracks.map((track) => {
                const trackProgress = progress?.tracks[track.id];
                const attempted = trackProgress?.attemptedCount ?? 0;
                const pct =
                  track.questionCount > 0
                    ? Math.round((attempted / track.questionCount) * 100)
                    : 0;

                return (
                  <Link
                    key={track.id}
                    href={`/practice/${track.slug}`}
                    className="rounded border border-black/10 p-4 hover:bg-black/5 dark:border-white/10 dark:hover:bg-white/5"
                  >
                    <div className="mb-1 flex items-center justify-between gap-2">
                      <span className="font-medium">{track.name}</span>
                      <span className="shrink-0 text-xs text-black/50 dark:text-white/50">
                        {token
                          ? `${attempted}/${track.questionCount} attempted`
                          : `${track.questionCount} question${track.questionCount === 1 ? "" : "s"}`}
                      </span>
                    </div>
                    {track.description && (
                      <p className="mb-2 text-sm text-black/60 dark:text-white/60">
                        {track.description}
                      </p>
                    )}
                    {token && (
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 flex-1 rounded-full bg-black/10 dark:bg-white/10">
                          <div
                            className="h-1.5 rounded-full bg-black dark:bg-white"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        {trackProgress && (
                          <span className="shrink-0 text-xs text-black/50 dark:text-white/50">
                            avg {trackProgress.avgScore.toFixed(1)}
                          </span>
                        )}
                      </div>
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
