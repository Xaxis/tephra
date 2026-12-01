"use client";
import { useEffect, useState } from "react";

type Theme = "light" | "dark";

/** Flips between night field and survey paper; remembers the choice. */
export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme | null>(null);
  useEffect(() => {
    const set = document.documentElement.dataset.theme as Theme | undefined;
    setTheme(set ?? (matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark"));
  }, []);
  const flip = () => {
    const next: Theme = theme === "light" ? "dark" : "light";
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem("theme", next);
    } catch {}
    setTheme(next);
    window.dispatchEvent(new CustomEvent("tephra-theme", { detail: next }));
  };
  return (
    <button
      type="button"
      className="icon-button"
      onClick={flip}
      aria-label={theme === "light" ? "Switch to the dark theme" : "Switch to the light theme"}
      title="Theme"
    >
      <svg viewBox="0 0 20 20" width="16" height="16" fill="none" aria-hidden="true">
        <circle cx="10" cy="10" r="4.2" stroke="currentColor" strokeWidth="1.5" />
        <path d="M10 5.8a4.2 4.2 0 0 1 0 8.4z" fill="currentColor" />
        <path
          d="M10 1.5v1.8M10 16.7v1.8M1.5 10h1.8M16.7 10h1.8M4 4l1.3 1.3M14.7 14.7 16 16M4 16l1.3-1.3M14.7 5.3 16 4"
          stroke="currentColor"
          strokeWidth="1.3"
          strokeLinecap="round"
        />
      </svg>
    </button>
  );
}
