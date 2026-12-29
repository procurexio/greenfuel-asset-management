// src/app/dashboard/change-password/page.jsx
"use client";

import { useState } from "react";
import { useSession } from "@/components/SessionProvider";
import { Alert, Button, Card, PageHeader, PasswordField } from "@/components/ui";
import { api } from "@/lib/client";

export default function ChangePasswordPage() {
  const { user } = useSession();
  const [form, setForm] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const first = user.must_change_password;
  const field = (name) => ({ value: form[name], required: true, onChange: (e) => { setError(""); setForm((f) => ({ ...f, [name]: e.target.value })); } });

  const onSubmit = async (e) => {
    e.preventDefault();
    if (form.newPassword !== form.confirmPassword) return setError("The new passwords don't match.");
    if (form.newPassword === form.currentPassword) return setError("Choose a password that is different from the current one.");
    setBusy(true);
    setError("");
    try {
      const { currentPassword, newPassword } = form;
      // A wrong current password is also a 401. It must not end the session.
      await api("/api/auth/change-password", { method: "POST", body: { currentPassword, newPassword }, signOutOn401: false });
      setDone(true);
      setTimeout(() => window.location.assign("/dashboard"), 1200);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-md space-y-6">
      <PageHeader title={first ? "Set your password" : "Change password"}
        description={first ? "You signed in with a temporary password. Choose your own to continue." : "You stay signed in here. Other devices are signed out."} />
      <Card>
        {done ? <Alert tone="success">Password changed. Taking you to the dashboard.</Alert> : (
          <form onSubmit={onSubmit} className="space-y-4">
            {error && <Alert>{error}</Alert>}
            <PasswordField label={first ? "Temporary password" : "Current password"} autoComplete="current-password" {...field("currentPassword")} />
            <PasswordField label="New password" autoComplete="new-password" minLength={8} maxLength={72} hint="At least 8 characters." {...field("newPassword")} />
            <PasswordField label="Confirm new password" autoComplete="new-password" {...field("confirmPassword")} />
            <Button type="submit" variant="primary" busy={busy} className="w-full">{busy ? "Saving…" : "Save password"}</Button>
          </form>
        )}
      </Card>
    </div>
  );
}
