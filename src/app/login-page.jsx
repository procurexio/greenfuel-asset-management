// src/app/login-page.jsx
"use client";

import { useState } from "react";
import Brand from "@/components/Brand";
import ThemeToggle from "@/components/ThemeToggle";
import { Alert, Button, Field, PasswordField } from "@/components/ui";
import { api } from "@/lib/client";

// Widths of alternating bars and gaps, drawn to look like a barcode. It encodes nothing.
const BARS = [2, 1, 1, 2, 3, 1, 1, 1, 2, 2, 1, 3, 1, 1, 3, 1, 2, 1, 1, 2, 1, 3, 2, 1, 1, 1, 3, 2, 1, 1, 2, 1, 1, 3, 1, 2, 2, 1, 3, 1, 1, 1, 2, 3, 1, 1, 2, 1, 2];

/** The sticker found on company equipment, drawn large. It is always white, like the real one. */
function EquipmentLabel() {
  let x = 0;
  return (
    <div aria-hidden className="w-full max-w-md -rotate-3 rounded-2xl bg-white p-7 text-[#26211f] shadow-[0_30px_60px_rgb(0_0_0/0.35)]">
      <div className="flex items-start justify-between">
        <span className="block h-14 w-[33px] bg-left bg-no-repeat" style={{ backgroundImage: "url(/greenfuel-logo.png)", backgroundSize: "auto 100%" }} />
        <span className="size-5 rounded-full bg-[#063f38] shadow-[inset_0_2px_3px_rgb(0_0_0/0.4)]" />
      </div>
      <p className="mt-6 text-sm text-[#586461]">Property of Greenfuel</p>
      <p className="mt-1 font-mono text-4xl font-semibold tracking-tight xl:text-5xl">GF-LAP-001</p>
      <svg viewBox={`0 0 ${BARS.reduce((a, b) => a + b, 0)} 16`} preserveAspectRatio="none" className="mt-7 h-16 w-full" shapeRendering="crispEdges">
        {BARS.map((width, i) => {
          const bar = i % 2 === 0 && <rect key={i} x={x} width={width} height="16" fill="currentColor" />;
          x += width;
          return bar;
        })}
      </svg>
    </div>
  );
}

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [capsLock, setCapsLock] = useState(false);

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

  // Browsers only report Caps Lock on real key presses, so autofill is skipped.
  const checkCapsLock = (e) => setCapsLock(e.getModifierState?.("CapsLock") ?? false);

  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-[#063f38] p-12 text-white lg:flex xl:p-16">
        <div className="flex flex-1 items-center justify-center py-10"><EquipmentLabel /></div>
        <div className="relative">
          <p className="max-w-md text-4xl leading-tight font-semibold tracking-tight text-balance">Every asset has a label, a holder and a history.</p>
          <p className="mt-4 max-w-md text-[#b9dcd5]">Register equipment, issue it to people and keep software licenses in one place.</p>
        </div>
      </aside>

      <div className="flex flex-col bg-surface">
        <header className="flex h-20 items-center justify-between px-6 sm:px-10">
          <Brand />
          <ThemeToggle />
        </header>
        <main className="flex flex-1 items-center justify-center px-6 pt-4 pb-24 sm:px-10">
          <div className="w-full max-w-sm">
            <h1 className="text-3xl font-semibold tracking-tight">Sign in</h1>
            <p className="mt-2 text-muted">Use the account your administrator created for you.</p>
            <form onSubmit={handleLogin} onKeyUp={checkCapsLock} className="mt-8 space-y-5 [&_.control]:min-h-12 [&_.control]:text-base">
              {error && <Alert>{error}</Alert>}
              <Field label="Work email" type="email" autoComplete="username" autoFocus required maxLength={254}
                value={email} onChange={(e) => setEmail(e.target.value)} />
              <PasswordField label="Password" autoComplete="current-password" required
                hint={capsLock ? "Caps Lock is on." : undefined}
                value={password} onChange={(e) => setPassword(e.target.value)} />
              <Button type="submit" variant="primary" busy={loading} className="h-12 w-full text-base">
                {loading ? "Signing in…" : "Sign in"}
              </Button>
            </form>
            <p className="mt-8 border-t border-line pt-5 text-sm text-muted">Forgot your password? Ask an administrator to reset it.</p>
          </div>
        </main>
      </div>
    </div>
  );
}
