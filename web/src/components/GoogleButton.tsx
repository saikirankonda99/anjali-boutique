"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { apiErrorMessage, getAuthConfig, loginWithGoogle } from "@/lib/api";
import { useAuthStore } from "@/lib/store";

const SCRIPT_URL = "https://accounts.google.com/gsi/client";

interface GoogleIdentity {
  initialize: (options: { client_id: string; callback: (response: { credential?: string }) => void }) => void;
  renderButton: (element: HTMLElement, options: Record<string, string | number>) => void;
}

function googleIdentity(): GoogleIdentity | undefined {
  return (window as unknown as { google?: { accounts?: { id?: GoogleIdentity } } }).google?.accounts?.id;
}

function loadScript(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (googleIdentity()) return resolve();
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${SCRIPT_URL}"]`);
    const script = existing ?? document.createElement("script");
    script.addEventListener("load", () => resolve());
    script.addEventListener("error", () => reject(new Error("Google could not be loaded")));
    if (!existing) {
      script.src = SCRIPT_URL;
      script.async = true;
      document.head.appendChild(script);
    }
  });
}

// Google's own "Continue with Google" button. It shows nothing at all when
// Google sign-in is switched off or Google cannot be reached, so the email
// form below it always still works.
export default function GoogleButton({ onError }: { onError: (message: string) => void }) {
  const router = useRouter();
  const { setAuth } = useAuthStore();
  const holder = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const clientId =
          process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || (await getAuthConfig()).google_client_id;
        if (!clientId || cancelled) return;
        await loadScript();
        const google = googleIdentity();
        if (!google || cancelled || !holder.current) return;
        google.initialize({
          client_id: clientId,
          callback: async (response) => {
            if (!response.credential) return;
            setBusy(true);
            onError("");
            try {
              const data = await loginWithGoogle(response.credential);
              setAuth(data.user, data.access_token);
              router.push("/");
            } catch (err) {
              onError(apiErrorMessage(err, "Google sign-in did not work. Try again, or use your email below."));
            } finally {
              setBusy(false);
            }
          },
        });
        const width = Math.max(200, Math.min(400, Math.floor(holder.current.offsetWidth)));
        google.renderButton(holder.current, {
          type: "standard",
          theme: "outline",
          size: "large",
          text: "continue_with",
          shape: "rectangular",
          logo_alignment: "center",
          width,
        });
        setReady(true);
      } catch {
        // Leave the page as it is: the email form is still there.
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className={ready ? "mb-6" : "hidden"}>
      <div ref={holder} className="flex min-h-[44px] w-full justify-center" />
      {busy && <p className="mt-2 text-center text-sm text-muted">Signing you in</p>}
      <p className="mt-6 flex items-center gap-3 text-sm text-muted">
        <span className="h-px flex-1 bg-thread" />
        or use your email
        <span className="h-px flex-1 bg-thread" />
      </p>
    </div>
  );
}
