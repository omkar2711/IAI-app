"use client";

import Link from "next/link";
import { useAuth } from "@/lib/auth-context";

export function Nav() {
  const { user, logout, isLoading } = useAuth();

  return (
    <header className="border-b border-black/10 dark:border-white/10">
      <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3">
        <Link href="/" className="font-semibold">
          Interview AI
        </Link>
        <nav className="flex items-center gap-4 text-sm">
          <Link href="/practice">Practice</Link>
          <Link href="/interview">Mock interview</Link>
          {isLoading ? null : user ? (
            <>
              <span className="text-black/60 dark:text-white/60">
                {user.name}
              </span>
              <button onClick={logout} className="underline">
                Log out
              </button>
            </>
          ) : (
            <>
              <Link href="/login">Log in</Link>
              <Link href="/register">Sign up</Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
