// src/components/ThemeToggle.jsx
"use client";

import { Moon, Sun } from "lucide-react";

export default function ThemeToggle() {
  // The inline script in the root layout applies the saved theme before first paint.
  const toggle = () => {
    const dark = document.documentElement.classList.toggle("dark");
    localStorage.setItem("theme", dark ? "dark" : "light");
  };

  return (
    <button type="button" onClick={toggle} aria-label="Switch between light and dark" title="Light or dark"
      className="flex size-9 items-center justify-center rounded-lg text-muted hover:bg-sunken hover:text-ink">
      <Moon size={18} className="dark:hidden" />
      <Sun size={18} className="hidden dark:block" />
    </button>
  );
}
