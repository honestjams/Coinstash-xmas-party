"use client";

import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

export function Switch({
  checked,
  onChange,
  label,
  description,
  disabled,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  label: string;
  description?: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="flex min-h-14 w-full items-center justify-between gap-4 text-left disabled:opacity-60"
    >
      <span>
        <span className="block font-semibold">{label}</span>
        {description ? <span className="block text-sm text-muted">{description}</span> : null}
      </span>
      <span
        className={cn(
          "flex h-8 w-14 shrink-0 items-center rounded-full p-1 transition-colors",
          checked ? "justify-end bg-primary" : "justify-start bg-surface-2 border border-border",
        )}
      >
        <motion.span
          layout
          transition={{ type: "spring", stiffness: 600, damping: 35 }}
          className="size-6 rounded-full bg-white shadow"
        />
      </span>
    </button>
  );
}
