"use client";
import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

export default function ThemeToggle() {
  const [dark, setDark] = useState(false);
  useEffect(
    () => setDark(document.documentElement.dataset.theme === "dark"),
    [],
  );
  function toggle() {
    const root = document.documentElement;
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    root.dataset.theme = next;
    setDark(next === "dark");
    try {
      localStorage.setItem("postfold-theme", next);
    } catch {
      // Keep the theme for this tab when storage is disabled.
    }
  }
  return (
    <button
      className="theme circle"
      aria-label="Dark theme"
      aria-pressed={dark}
      onClick={toggle}
    >
      <Moon className="moon" size={20} />
      <Sun className="sun" size={20} />
    </button>
  );
}
