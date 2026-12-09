"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useOptimistic, useState, useTransition } from "react";
import { castVote } from "@/app/(app)/actions";
import { cn } from "@/lib/utils";

type Person = { id: string; display_name: string };

export function VotePicker({
  awardId,
  people,
  currentNomineeId,
}: {
  awardId: number;
  people: Person[];
  currentNomineeId: string | null;
}) {
  const [pending, start] = useTransition();
  const [nominee, setNominee] = useOptimistic(currentNomineeId);
  const [error, setError] = useState<string>();
  const [justVoted, setJustVoted] = useState(false);

  return (
    <div className="mt-3">
      <label className="sr-only" htmlFor={`vote-${awardId}`}>
        Your vote
      </label>
      <div className="relative">
        <select
          id={`vote-${awardId}`}
          value={nominee ?? ""}
          disabled={pending}
          onChange={(e) => {
            const id = e.target.value;
            if (!id) return;
            setError(undefined);
            start(async () => {
              setNominee(id);
              const r = await castVote(awardId, id);
              if (r.error) setError(r.error);
              else {
                setJustVoted(true);
                setTimeout(() => setJustVoted(false), 1600);
              }
            });
          }}
          className={cn(
            "h-12 w-full appearance-none rounded-2xl border bg-surface-2 pl-4 pr-10 font-semibold outline-none transition focus:ring-4 focus:ring-primary/15",
            nominee ? "border-primary/60 text-text" : "border-border text-muted",
          )}
        >
          <option value="">Pick someone…</option>
          {people.map((p) => (
            <option key={p.id} value={p.id}>
              {p.display_name}
            </option>
          ))}
        </select>
        <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-muted">
          {pending ? "…" : nominee ? "✓" : "▾"}
        </span>
      </div>
      <AnimatePresence>
        {justVoted ? (
          <motion.p
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="mt-2 text-sm font-semibold text-primary"
          >
            Vote locked in 🗳️ (you can change it until voting closes)
          </motion.p>
        ) : null}
      </AnimatePresence>
      {error ? <p className="mt-2 animate-shake text-sm font-semibold text-accent">{error}</p> : null}
    </div>
  );
}
