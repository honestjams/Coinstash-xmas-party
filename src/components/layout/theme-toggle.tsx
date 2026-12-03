"use client";

import { motion } from "framer-motion";
import { useSyncExternalStore } from "react";

function subscribe(cb: () => void) {
  const obs = new MutationObserver(cb);
  obs.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => obs.disconnect();
}

export function ThemeToggle() {
  const isDark = useSyncExternalStore(
    subscribe,
    () => document.documentElement.classList.contains("dark"),
    () => true,
  );

  function toggle() {
    const next = !isDark;
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("theme", next ? "dark" : "light");
  }

  return (
    <motion.button
      type="button"
      onClick={toggle}
      whileTap={{ scale: 0.9, rotate: -15 }}
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      className="grid size-11 place-items-center rounded-2xl border border-border bg-surface text-lg"
    >
      {isDark ? "☀️" : "🌙"}
    </motion.button>
  );
}
