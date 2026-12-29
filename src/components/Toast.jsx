// src/components/Toast.jsx
"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { CheckCircle2, CircleAlert, X } from "lucide-react";

const ToastContext = createContext(null);

/** const toast = useToast(); toast.success("Saved"); toast.error("…"); */
export const useToast = () => useContext(ToastContext);

let nextId = 0;

export default function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const dismiss = useCallback((id) => setToasts((all) => all.filter((t) => t.id !== id)), []);

  const value = useMemo(() => {
    const show = (tone) => (text) => {
      const id = ++nextId;
      setToasts((all) => [...all.slice(-2), { id, tone, text }]);
      setTimeout(() => dismiss(id), tone === "error" ? 8000 : 4500);
    };
    return { success: show("success"), error: show("error") };
  }, [dismiss]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-4 z-50 flex flex-col items-end gap-2">
        {toasts.map(({ id, tone, text }) => (
          <div key={id} className="animate-rise pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-lg border border-line bg-surface p-3 text-sm shadow-pop">
            {tone === "error"
              ? <CircleAlert size={18} className="mt-px shrink-0 text-danger" />
              : <CheckCircle2 size={18} className="mt-px shrink-0 text-brand" />}
            <p className="flex-1">{text}</p>
            <button type="button" onClick={() => dismiss(id)} aria-label="Dismiss" className="rounded text-muted hover:text-ink">
              <X size={16} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
