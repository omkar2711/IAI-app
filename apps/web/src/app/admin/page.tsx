"use client";

import Link from "next/link";
import { useAuth } from "@/lib/auth-context";

export default function AdminPage() {
  const { user, isLoading } = useAuth();

  if (isLoading) return null;

  if (!user || user.role !== "admin") {
    return (
      <p className="rounded border border-black/10 p-4 text-sm dark:border-white/10">
        <Link href="/login" className="underline">
          Log in
        </Link>{" "}
        as an admin to view this page.
      </p>
    );
  }

  return (
    <div>
      <h1 className="mb-2 text-xl font-semibold">Admin dashboard</h1>
      <p className="text-sm text-black/60 dark:text-white/60">
        Coming soon — user, instructor, and content management will live
        here.
      </p>
    </div>
  );
}
