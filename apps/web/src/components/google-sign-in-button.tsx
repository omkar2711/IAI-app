"use client";

import { useEffect, useRef } from "react";
import type { UserRole } from "@interview-ai/shared-types";

interface GoogleCredentialResponse {
  credential: string;
}

interface GoogleAccountsId {
  initialize: (config: {
    client_id: string;
    callback: (response: GoogleCredentialResponse) => void;
  }) => void;
  renderButton: (parent: HTMLElement, options: Record<string, unknown>) => void;
}

function getGoogleAccountsId(): GoogleAccountsId | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    google?: { accounts?: { id?: GoogleAccountsId } };
  };
  return w.google?.accounts?.id ?? null;
}

export function GoogleSignInButton({
  role,
  onCredential,
}: {
  role: UserRole;
  onCredential: (idToken: string) => void;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

  useEffect(() => {
    if (!clientId || !containerRef.current) return;

    let cancelled = false;
    const tryRender = () => {
      if (cancelled) return;
      const accountsId = getGoogleAccountsId();
      if (!accountsId) {
        // Google's script loads asynchronously — retry briefly.
        setTimeout(tryRender, 200);
        return;
      }
      accountsId.initialize({
        client_id: clientId,
        callback: (response) => onCredential(response.credential),
      });
      if (containerRef.current) {
        containerRef.current.innerHTML = "";
        accountsId.renderButton(containerRef.current, {
          theme: "outline",
          size: "large",
          width: 320,
        });
      }
    };
    tryRender();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clientId, role]);

  if (!clientId) return null;

  return <div ref={containerRef} />;
}
