"use client";

import { useState, useTransition } from "react";
import { resetAwardReveals, revealNextAward, setVotingOpen } from "@/app/(app)/admin/actions";
import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/field";
import { Switch } from "@/components/ui/switch";

export function VotingToggle({ open }: { open: boolean }) {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ error?: string; success?: string }>({});
  return (
    <>
      <Switch
        checked={open}
        disabled={pending}
        label={open ? "Voting is OPEN" : "Voting is closed"}
        description={open ? "Staff can vote and change votes." : "Turn on when you want votes to start."}
        onChange={(v) => start(async () => setMsg(await setVotingOpen(v)))}
      />
      <FormMessage tone={msg.error ? "error" : "success"}>{msg.error}</FormMessage>
    </>
  );
}

export function RevealControls({ nextTitle, revealedCount }: { nextTitle: string | null; revealedCount: number }) {
  const [pending, start] = useTransition();
  const [confirm, setConfirm] = useState(false);
  const [msg, setMsg] = useState<{ error?: string; success?: string }>({});

  return (
    <div className="space-y-3">
      {nextTitle ? (
        <Button className="w-full" loading={pending} onClick={() => start(async () => setMsg(await revealNextAward()))}>
          🥁 Reveal: {nextTitle}
        </Button>
      ) : (
        <p className="rounded-2xl bg-surface-2 p-3 text-center text-sm text-muted">All awards revealed 🎉</p>
      )}
      <p className="text-xs text-muted">Revealing an award also closes voting.</p>
      <FormMessage tone={msg.error ? "error" : "success"} key={msg.error ?? msg.success}>
        {msg.error ?? msg.success}
      </FormMessage>
      {revealedCount > 0 ? (
        confirm ? (
          <div className="grid grid-cols-2 gap-2">
            <Button variant="ghost" onClick={() => setConfirm(false)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              loading={pending}
              onClick={() =>
                start(async () => {
                  setMsg(await resetAwardReveals());
                  setConfirm(false);
                })
              }
            >
              Hide all winners
            </Button>
          </div>
        ) : (
          <Button variant="ghost" className="w-full text-sm text-muted" onClick={() => setConfirm(true)}>
            Reset reveals (for a rehearsal)
          </Button>
        )
      ) : null}
    </div>
  );
}
