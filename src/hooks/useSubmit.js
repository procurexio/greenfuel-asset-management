// src/hooks/useSubmit.js
"use client";

import { useState } from "react";
import { useToast } from "@/components/Toast";

/** Runs a save once at a time and reports the result the same way everywhere. */
export function useSubmit(action, { success, onDone }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async () => {
    setBusy(true);
    setError("");
    try {
      const result = await action();
      toast.success(typeof success === "function" ? success(result) : success);
      onDone?.(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };
  return { submit, busy, error, setError };
}
