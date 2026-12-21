"use client";
import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

import styled from "@emotion/styled";
import { Button } from "@/frontend/shared/ui";
const Toggle = styled(Button)`
  border: 1px solid var(--line);
  &:hover {
    background: var(--wash);
  }
  .sun,
  [data-theme="dark"] & .moon {
    display: none;
  }
  [data-theme="dark"] & .sun {
    display: block;
  }
  @media (max-width: 700px) {
    width: 38px;
    height: 38px;
  }
`;

export function ThemeToggle() {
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
    <Toggle
      variant="icon"
      aria-label="Dark theme"
      aria-pressed={dark}
      onClick={toggle}
    >
      <Moon className="moon" size={20} />
      <Sun className="sun" size={20} />
    </Toggle>
  );
}
