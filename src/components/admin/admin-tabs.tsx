"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

const TABS = [
  { href: "/admin", label: "People", icon: "👥" },
  { href: "/admin/santa", label: "Santa", icon: "🎁" },
  { href: "/admin/awards", label: "Awards", icon: "🏆" },
  { href: "/admin/quiz", label: "Quiz", icon: "🧠" },
  { href: "/admin/game", label: "Game", icon: "🎮" },
];

export function AdminTabs() {
  const path = usePathname();
  return (
    <nav className="mt-4 grid grid-cols-5 gap-1 rounded-2xl border border-border bg-surface p-1">
      {TABS.map((t) => {
        const active = t.href === "/admin" ? path === "/admin" : path.startsWith(t.href);
        return (
          <Link
            key={t.href}
            href={t.href}
            className={cn(
              "relative flex min-h-11 flex-col items-center justify-center rounded-xl text-xs font-semibold sm:flex-row sm:gap-1 sm:text-sm",
              active ? "text-primary-fg" : "text-muted",
            )}
          >
            {active ? (
              <motion.span
                layoutId="admin-tab"
                className="absolute inset-0 rounded-xl bg-primary"
                transition={{ type: "spring", stiffness: 500, damping: 35 }}
              />
            ) : null}
            <span className="relative">{t.icon}</span>
            <span className="relative">{t.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
