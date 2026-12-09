"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

const BASE = [
  { href: "/", label: "Home", icon: "🏠" },
  { href: "/bingo", label: "Bingo", icon: "📸" },
  { href: "/quiz", label: "Quiz", icon: "🧠" },
  { href: "/leaderboard", label: "Board", icon: "📈" },
  { href: "/me", label: "Me", icon: "🧑‍🎄" },
];

export function BottomNav({ isAdmin }: { isAdmin: boolean }) {
  const path = usePathname();
  const items = isAdmin ? [...BASE, { href: "/admin", label: "Admin", icon: "🛠️" }] : BASE;

  return (
    <nav className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface/90 backdrop-blur-xl">
      <ul className="mx-auto flex max-w-xl">
        {items.map((item) => {
          const active = item.href === "/" ? path === "/" : path.startsWith(item.href);
          return (
            <li key={item.href} className="flex-1">
              <Link
                href={item.href}
                className={cn(
                  "relative flex min-h-16 flex-col items-center justify-center gap-0.5 text-xs font-semibold transition-colors",
                  active ? "text-primary" : "text-muted",
                )}
              >
                {active ? (
                  <motion.span
                    layoutId="nav-pill"
                    className="absolute inset-x-4 top-0 h-0.5 rounded-full bg-primary"
                    transition={{ type: "spring", stiffness: 500, damping: 35 }}
                  />
                ) : null}
                <motion.span whileTap={{ scale: 0.85 }} className="text-xl leading-none">
                  {item.icon}
                </motion.span>
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
