"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useState, useTransition } from "react";
import { claimDrop } from "@/app/(app)/game-actions";
import { Button } from "@/components/ui/button";
import { Confetti } from "@/components/ui/confetti";

const OUTCOMES: Record<string, { emoji: string; title: string; tone: string }> = {
  checkin: { emoji: "🧱", title: "Block mined. You're in!", tone: "text-primary" },
  airdrop: { emoji: "🪂", title: "Airdrop landed!", tone: "text-primary" },
  whale: { emoji: "🐋", title: "WHALE ALLOCATION", tone: "text-gold" },
  rug: { emoji: "🧶", title: "Rugged. Should have DYOR.", tone: "text-accent" },
};

export function ClaimDrop({
  dropId,
  kind,
  claimed,
}: {
  dropId: number;
  kind: "checkin" | "airdrop";
  claimed: { outcome: string; amount: number } | null;
}) {
  const [pending, start] = useTransition();
  const [result, setResult] = useState(claimed);
  const [fresh, setFresh] = useState(false);
  const [error, setError] = useState<string>();
  const [suspense, setSuspense] = useState(false);

  if (result) {
    const o = OUTCOMES[result.outcome] ?? OUTCOMES.airdrop!;
    return (
      <div className="text-center">
        {fresh && result.amount > 0 ? <Confetti /> : null}
        <motion.p
          initial={fresh ? { scale: 0.2, rotate: -20 } : false}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: "spring", stiffness: 260, damping: 14 }}
          className="text-7xl"
        >
          {o.emoji}
        </motion.p>
        <p className={`mt-3 font-display text-2xl font-extrabold ${o.tone}`}>{o.title}</p>
        <p className={`mt-1 font-mono text-3xl font-bold tabular-nums ${result.amount < 0 ? "text-accent" : "text-gold"}`}>
          {result.amount > 0 ? "+" : ""}
          {result.amount.toLocaleString()} sats
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3 text-center">
      <AnimatePresence mode="wait">
        {suspense ? (
          <motion.p
            key="spin"
            className="text-6xl"
            animate={{ rotate: [0, -12, 12, -12, 12, 0], scale: [1, 1.1, 1] }}
            transition={{ duration: 0.9, repeat: Infinity }}
          >
            🎰
          </motion.p>
        ) : (
          <motion.p key="idle" className="text-6xl">
            {kind === "checkin" ? "🧱" : "🎁"}
          </motion.p>
        )}
      </AnimatePresence>
      <Button
        className="w-full text-lg"
        loading={pending}
        onClick={() =>
          start(async () => {
            setError(undefined);
            if (kind === "airdrop") setSuspense(true);
            const [r] = await Promise.all([
              claimDrop(dropId),
              new Promise((res) => setTimeout(res, kind === "airdrop" ? 1800 : 0)),
            ]);
            setSuspense(false);
            if (r.error || r.outcome === undefined) setError(r.error ?? "Something went wrong");
            else {
              setFresh(true);
              setResult({ outcome: r.outcome, amount: r.amount ?? 0 });
            }
          })
        }
      >
        {kind === "checkin" ? "⛏️ Mine the Genesis Block" : "🪂 Claim airdrop"}
      </Button>
      {kind === "airdrop" ? <p className="text-xs text-muted">One claim each. Not financial advice.</p> : null}
      {error ? <p className="text-sm font-semibold text-accent">{error}</p> : null}
    </div>
  );
}
