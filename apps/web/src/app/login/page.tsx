"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import type { UserRole } from "@interview-ai/shared-types";
import { api, ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { GoogleSignInButton } from "@/components/google-sign-in-button";

const ROLES: { value: UserRole; label: string }[] = [
  { value: "learner", label: "Learner" },
  { value: "instructor", label: "Instructor" },
  { value: "admin", label: "Admin" },
];

function landingPathFor(role: UserRole) {
  if (role === "instructor") return "/instructor";
  if (role === "admin") return "/admin";
  return "/practice";
}

export default function LoginPage() {
  const router = useRouter();
  const { setAuth } = useAuth();
  const [role, setRole] = useState<UserRole>("learner");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      const result = await api.login({ email, password, role });
      setAuth(result);
      router.push(landingPathFor(result.user.role));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong");
    } finally {
      setIsSubmitting(false);
    }
  };

  const onGoogleCredential = async (idToken: string) => {
    setError(null);
    setIsSubmitting(true);
    try {
      const result = await api.googleLogin({ idToken, role });
      setAuth(result);
      router.push(landingPathFor(result.user.role));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Google sign-in failed");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-sm">
      <h1 className="mb-6 text-xl font-semibold">Log in</h1>

      <div className="mb-6 flex gap-2 text-sm">
        {ROLES.map((r) => (
          <button
            key={r.value}
            type="button"
            onClick={() => {
              setRole(r.value);
              setError(null);
            }}
            className={`rounded border px-3 py-1.5 ${
              role === r.value
                ? "border-black bg-black text-white dark:border-white dark:bg-white dark:text-black"
                : "border-black/15 dark:border-white/15"
            }`}
          >
            {r.label}
          </button>
        ))}
      </div>

      {role !== "learner" && (
        <p className="mb-4 text-sm text-black/60 dark:text-white/60">
          {role === "instructor" ? "Instructor" : "Admin"} access is limited
          to approved emails.
        </p>
      )}

      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        <label className="flex flex-col gap-1 text-sm">
          Email
          <input
            type="email"
            className="rounded border border-black/15 px-3 py-2 dark:border-white/15 dark:bg-transparent"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Password
          <input
            type="password"
            className="rounded border border-black/15 px-3 py-2 dark:border-white/15 dark:bg-transparent"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </label>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button
          type="submit"
          disabled={isSubmitting}
          className="rounded bg-black px-3 py-2 text-sm font-medium text-white disabled:opacity-50 dark:bg-white dark:text-black"
        >
          {isSubmitting ? "Logging in..." : "Log in"}
        </button>
      </form>

      <div className="my-5 flex items-center gap-3 text-xs text-black/40 dark:text-white/40">
        <div className="h-px flex-1 bg-black/10 dark:bg-white/10" />
        or
        <div className="h-px flex-1 bg-black/10 dark:bg-white/10" />
      </div>

      <GoogleSignInButton role={role} onCredential={onGoogleCredential} />

      {role === "learner" && (
        <p className="mt-6 text-sm text-black/60 dark:text-white/60">
          New here?{" "}
          <Link href="/register" className="underline">
            Sign up
          </Link>
        </p>
      )}
    </div>
  );
}
