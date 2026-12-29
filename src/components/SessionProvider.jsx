// src/components/SessionProvider.jsx
"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api, DATA_CHANGED } from "@/lib/client";

const SessionContext = createContext(null);
const CHECK_INTERVAL_MS = 5 * 60 * 1000;

/** The signed-in user and their permissions, loaded once and shared by every page. */
export function useSession() {
  return useContext(SessionContext);
}

export default function SessionProvider({ children }) {
  const [user, setUser] = useState(null);
  const [error, setError] = useState(null);

  // api() sends the browser to the sign-in page when the session has ended.
  const refresh = useCallback(async () => {
    try {
      setUser(await api("/api/auth/me"));
      setError(null);
    } catch (err) {
      setError(err);
    }
  }, []);

  useEffect(() => {
    refresh();
    const onVisible = () => document.visibilityState === "visible" && refresh();
    const timer = setInterval(refresh, CHECK_INTERVAL_MS);
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener(DATA_CHANGED, refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener(DATA_CHANGED, refresh);
    };
  }, [refresh]);

  const signOut = useCallback(async () => {
    await api("/api/auth/logout", { method: "POST", body: {} });
    // A full load drops everything the previous user had on screen.
    window.location.assign("/");
  }, []);

  const value = useMemo(() => {
    const granted = new Set(user?.permissions);
    return {
      user, error, refresh, signOut,
      can: (permission) => granted.has(permission),
      isAdmin: user?.role === "admin",
    };
  }, [user, error, refresh, signOut]);

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}
