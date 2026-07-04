"use client";

import Link from "next/link";
import { useAuth } from "@/lib/auth-context";

export default function InstructorPage() {
  const { user, isLoading } = useAuth();

  if (isLoading) return null;

  if (!user || user.role !== "instructor") {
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
      <h1 className="mb-2 text-xl font-semibold">Instructor dashboard</h1>
      <p className="text-sm text-black/60 dark:text-white/60">
        Coming soon — scheduling availability and running live interviews
        with learners will live here.
      </p>
    </div>
  );
}
