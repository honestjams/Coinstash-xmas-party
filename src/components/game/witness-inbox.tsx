"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useState, useTransition } from "react";
import { confirmMission } from "@/app/(app)/game-actions";
import { Card } from "@/components/ui/card";
import type { MyMissions } from "@/types/database";

export function WitnessInbox({ items }: { items: MyMissions["to_confirm"] }) {
  return (
    <Card className="mt-4 border-gold/50">
      <h2 className="font-display text-lg font-bold">👀 Did you see it happen?</h2>
      <p className="text-sm text-muted">You were named as a witness. Be honest, anon.</p>
      <ul className="mt-3 space-y-2">
        <AnimatePresence initial={false}>
          {items.map((it) => (
            <WitnessRow key={`${it.user_id}-${it.mission_id}`} item={it} />
          ))}
        </AnimatePresence>
      </ul>
    </Card>
  );
}

function WitnessRow({ item }: { item: MyMissions["to_confirm"][number] }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string>();
  const act = (ok: boolean) =>
    start(async () => {
      const r = await confirmMission(item.user_id, item.mission_id, ok);
      if (r.error) setError(r.error);
    });
  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, height: 0 }}
      className="rounded-2xl bg-surface-2 p-3"
    >
      <p className="text-sm">
        <strong>{item.display_name}</strong> says they completed:
      </p>
      <p className="mt-1 font-semibold">&ldquo;{item.text}&rdquo;</p>
      <div className="mt-2 grid grid-cols-2 gap-2">
        <button
          type="button"
          disabled={pending}
          onClick={() => act(false)}
          className="min-h-11 rounded-xl border border-border font-semibold text-muted disabled:opacity-50"
        >
          🧢 Cap
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={() => act(true)}
          className="min-h-11 rounded-xl bg-primary font-semibold text-primary-fg disabled:opacity-50"
        >
          ✅ Legit
        </button>
      </div>
      {error ? <p className="mt-1 text-sm text-accent">{error}</p> : null}
    </motion.li>
  );
}
