"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

export function FeatureCard({
  href,
  icon,
  title,
  body,
  status,
}: {
  href?: string;
  icon: string;
  title: string;
  body: string;
  status: "live" | "soon";
}) {
  const inner = (
    <motion.div
      whileHover={href ? { y: -2 } : undefined}
      whileTap={href ? { scale: 0.98 } : undefined}
      transition={{ type: "spring", stiffness: 400, damping: 28 }}
      className={cn(
        "flex h-full flex-col rounded-3xl border bg-surface p-4 transition-shadow",
        href ? "border-border hover:shadow-[0_12px_32px_-12px_var(--glow)]" : "border-dashed border-border opacity-75",
      )}
    >
      <div className="flex items-start justify-between">
        <span className="text-3xl">{icon}</span>
        <span
          className={cn(
            "rounded-full px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider",
            status === "live" ? "bg-primary/15 text-primary" : "bg-surface-2 text-muted",
          )}
        >
          {status === "live" ? "● Live" : "11 Dec"}
        </span>
      </div>
      <h3 className="mt-3 font-display text-lg font-bold leading-tight">{title}</h3>
      <p className="mt-1 text-sm text-muted">{body}</p>
    </motion.div>
  );
  return href ? <Link href={href}>{inner}</Link> : inner;
}
