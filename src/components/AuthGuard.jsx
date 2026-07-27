// src/components/AuthGuard.jsx

"use client";

import { useEffect, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";

const SESSION_KEY = "gf_login_ts";
const MAX_AGE_MS = 24 * 60 * 60 * 1000; // 24 hours
const CHECK_INTERVAL_MS = 5 * 60 * 1000; // 5 minutes

export default function AuthGuard({ children }) {
  const router = useRouter();
  const intervalRef = useRef(null);

  const logout = useCallback(async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST", credentials: "include" });
    } catch {}
    sessionStorage.removeItem(SESSION_KEY);
    window.location.href = "/";
  }, []);

  useEffect(() => {
    // Record login timestamp if not already set
    if (!sessionStorage.getItem(SESSION_KEY)) {
      sessionStorage.setItem(SESSION_KEY, Date.now().toString());
    }

    const checkSession = async () => {
      // Check client-side timer
      const loginTs = parseInt(sessionStorage.getItem(SESSION_KEY) || "0", 10);
      if (loginTs && Date.now() - loginTs > MAX_AGE_MS) {
        await logout();
        return;
      }

      // Verify with server
      try {
        const res = await fetch("/api/auth/me", { credentials: "include" });
        if (res.status === 401) {
          await logout();
        }
      } catch {
        // Network error — don't logout, just skip
      }
    };

    // Initial check
    checkSession();

    // Periodic checks
    intervalRef.current = setInterval(checkSession, CHECK_INTERVAL_MS);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [logout]);

  return children;
}
