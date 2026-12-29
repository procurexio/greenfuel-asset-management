// src/app/login-page.jsx
"use client";

import { useState } from "react";
import Brand from "@/components/Brand";
import ThemeToggle from "@/components/ThemeToggle";
import { Alert, Button, Field, PasswordField } from "@/components/ui";
import { api } from "@/lib/client";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const data = await api("/api/auth", { method: "POST", body: { email, password }, signOutOn401: false });
      // A full load, so nothing cached before sign-in survives.
      window.location.assign(data.must_change_password ? "/dashboard/change-password" : "/dashboard");
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex h-16 items-center justify-between px-5 sm:px-8">
        <Brand />
        <ThemeToggle />
      </header>
      <main className="flex flex-1 items-center justify-center px-4 pb-24">
        <div className="w-full max-w-sm rounded-xl border border-line bg-surface p-7">
          <h1 className="text-2xl font-semibold tracking-tight">Sign in</h1>
          <p className="mt-1 text-sm text-muted">Use the account your administrator created for you.</p>
          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            {error && <Alert>{error}</Alert>}
            <Field label="Email" type="email" autoComplete="username" autoFocus required maxLength={254}
              value={email} onChange={(e) => setEmail(e.target.value)} />
            <PasswordField label="Password" autoComplete="current-password" required
              value={password} onChange={(e) => setPassword(e.target.value)} />
            <Button type="submit" variant="primary" busy={loading} className="w-full">
              {loading ? "Signing in…" : "Sign in"}
            </Button>
          </form>
          <p className="mt-6 text-xs text-muted">Authorized personnel only. Forgot your password? Ask an administrator to reset it.</p>
        </div>
      </main>
    </div>
  );
}
