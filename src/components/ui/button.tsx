"use client";

import { motion, type HTMLMotionProps } from "framer-motion";
import { forwardRef } from "react";
import { cn } from "@/lib/utils";

type Variant = "primary" | "secondary" | "ghost" | "danger";

const variants: Record<Variant, string> = {
  primary:
    "bg-primary text-primary-fg shadow-[0_8px_24px_-8px_var(--glow)] hover:brightness-110",
  secondary:
    "bg-surface-2 text-text border border-border hover:border-primary/50",
  ghost: "bg-transparent text-text hover:bg-surface-2",
  danger: "bg-accent text-white hover:brightness-110",
};

export interface ButtonProps extends HTMLMotionProps<"button"> {
  variant?: Variant;
  loading?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", loading, disabled, children, ...props }, ref) => (
    <motion.button
      ref={ref}
      whileTap={{ scale: 0.97 }}
      transition={{ type: "spring", stiffness: 500, damping: 30 }}
      disabled={disabled || loading}
      className={cn(
        "inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl px-5 font-semibold transition-[filter,border-color,background-color] disabled:cursor-not-allowed disabled:opacity-50",
        variants[variant],
        className,
      )}
      {...props}
    >
      {loading ? <Spinner /> : null}
      {children as React.ReactNode}
    </motion.button>
  ),
);
Button.displayName = "Button";

export function Spinner() {
  return (
    <span
      aria-hidden
      className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent"
    />
  );
}
