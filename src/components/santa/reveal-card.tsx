"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useState } from "react";
import { Avatar } from "@/components/ui/avatar";

export function RevealCard({
  name,
  wishlist,
}: {
  name: string;
  wishlist: string;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="relative overflow-hidden rounded-3xl border border-primary/40 bg-surface">
      <AnimatePresence mode="wait" initial={false}>
        {!open ? (
          <motion.button
            key="closed"
            type="button"
            onClick={() => setOpen(true)}
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.08, rotate: 2 }}
            whileTap={{ scale: 0.97 }}
            className="flex w-full flex-col items-center gap-3 px-6 py-12 text-center"
          >
            <motion.span
              className="text-7xl"
              animate={{ rotate: [0, -8, 8, -5, 5, 0] }}
              transition={{ duration: 1.2, repeat: Infinity, repeatDelay: 1.8 }}
            >
              🎁
            </motion.span>
            <span className="font-display text-2xl font-extrabold">Tap to unwrap</span>
            <span className="text-sm text-muted">Check nobody&apos;s peeking over your shoulder 👀</span>
          </motion.button>
        ) : (
          <motion.div
            key="open"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ type: "spring", stiffness: 260, damping: 24 }}
            className="p-6"
          >
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-primary">
              You&apos;re buying for
            </p>
            <div className="mt-3 flex items-center gap-3">
              <Avatar name={name} className="size-14 text-lg" />
              <h2 className="font-display text-3xl font-extrabold leading-tight">{name}</h2>
            </div>
            <div className="mt-5 rounded-2xl bg-surface-2 p-4">
              <p className="mb-1 text-sm font-semibold text-muted">Their wishlist</p>
              {wishlist.trim() ? (
                <p className="whitespace-pre-wrap">{wishlist}</p>
              ) : (
                <p className="text-muted italic">
                  Nothing yet — they&apos;re playing it close to the chest. Check back later.
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="mt-4 min-h-11 text-sm font-semibold text-muted hover:text-text"
            >
              🙈 Hide again
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
