// src/components/Modal.jsx
"use client";

import { useEffect, useId, useRef, useState } from "react";
import { X } from "lucide-react";
import { Alert, Button } from "@/components/ui";

/** Native dialog: the browser handles focus, Escape and blocking the page behind it. */
export default function Modal({ open, onClose, title, children, busy = false, form = false, size = "max-w-md" }) {
  const ref = useRef(null);
  const titleId = useId();
  const edited = useRef(false);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    const dialog = ref.current;
    edited.current = false;
    setLeaving(false);
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const requestClose = () => {
    if (busy) return;
    if (form && edited.current) setLeaving(true);
    else onClose();
  };

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(e) => { e.preventDefault(); requestClose(); }}
      onInput={() => { edited.current = true; }}
      onMouseDown={(e) => !form && e.target === ref.current && requestClose()}
      className={`m-auto w-[calc(100%-2rem)] ${size} max-h-[calc(100dvh-2rem)] overflow-hidden rounded-2xl border border-line bg-surface p-0 text-ink shadow-pop open:animate-rise`}
    >
      {open && (
        <div className="flex max-h-[calc(100dvh-2rem)] flex-col">
          <div className="flex shrink-0 items-center justify-between gap-4 border-b border-line px-6 py-4">
            <h2 id={titleId} className="text-lg font-semibold tracking-tight">{title}</h2>
            <button type="button" onClick={requestClose} aria-label="Close" className="rounded-md p-1 text-muted hover:bg-sunken hover:text-ink">
              <X size={18} />
            </button>
          </div>
          {leaving && (
            <div role="alert" className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-line bg-sunken px-6 py-3 text-sm">
              <p>Close without saving? What you entered will be lost.</p>
              <div className="flex gap-2">
                <Button size="sm" autoFocus onClick={() => setLeaving(false)}>Keep editing</Button>
                <Button size="sm" variant="danger" onClick={onClose}>Discard</Button>
              </div>
            </div>
          )}
          <div className={`min-h-0 overflow-y-auto ${form ? "" : "p-6"}`}>{children}</div>
        </div>
      )}
    </dialog>
  );
}

/** Asks before an action, shows its progress, and keeps the error in view if it fails. */
export function ConfirmDialog({ open, ...props }) {
  return open ? <ConfirmBody {...props} /> : null;
}

function ConfirmBody({ onClose, onConfirm, title, confirmLabel, busyLabel, danger = false, icon, children }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const confirm = async () => {
    setBusy(true);
    setError("");
    try {
      await onConfirm();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <Modal open onClose={onClose} title={title} busy={busy}>
      <div className="space-y-4 text-sm">
        {children}
        {error && <Alert tone="error">{error}</Alert>}
        <div className="flex justify-end gap-2 pt-1">
          <Button onClick={onClose} disabled={busy}>Cancel</Button>
          <Button variant={danger ? "danger" : "primary"} icon={icon} onClick={confirm} busy={busy}>
            {busy ? busyLabel : confirmLabel}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
