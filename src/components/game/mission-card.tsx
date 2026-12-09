"use client";

import { useState, useTransition } from "react";
import { claimMission } from "@/app/(app)/game-actions";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { MyMissions } from "@/types/database";

type Mission = MyMissions["missions"][number];
type Person = { id: string; display_name: string };

const STATUS: Record<Mission["status"], [string, string]> = {
  assigned: ["To do", "bg-surface-2 text-muted"],
  claimed: ["Waiting on witness", "bg-gold/15 text-gold"],
  confirmed: ["Done ✓", "bg-primary/15 text-primary"],
  rejected: ["Witness said cap", "bg-accent/15 text-accent"],
};

export function MissionCard({ mission, people, open, index }: { mission: Mission; people: Person[]; open: boolean; index: number }) {
  const [pending, start] = useTransition();
  const [witness, setWitness] = useState(mission.witness_id ?? "");
  const [msg, setMsg] = useState<{ error?: string; success?: string }>({});
  const [label, cls] = STATUS[mission.status];
  const canClaim = open && mission.status !== "confirmed";

  return (
    <Card className={cn(mission.status === "confirmed" && "border-primary/50")}>
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-xs font-bold uppercase tracking-wider text-muted">Mission {index}</span>
        <span className={cn("rounded-full px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider", cls)}>
          {label}
        </span>
      </div>
      <p className="mt-2 font-display text-xl font-bold leading-snug">{mission.text}</p>
      <p className="mt-1 font-mono text-sm text-gold">+{mission.sats.toLocaleString()} sats</p>

      {mission.status === "claimed" ? (
        <p className="mt-3 text-sm text-muted">
          Waiting for <strong className="text-text">{mission.witness_name}</strong> to confirm. Nudge them to open the app.
        </p>
      ) : null}

      {canClaim ? (
        <div className="mt-3 space-y-2">
          <label htmlFor={`w-${mission.mission_id}`} className="text-sm font-semibold text-muted">
            {mission.status === "claimed" ? "Change witness" : "Done it? Who saw?"}
          </label>
          <div className="grid grid-cols-[1fr_auto] gap-2">
            <select
              id={`w-${mission.mission_id}`}
              value={witness}
              onChange={(e) => setWitness(e.target.value)}
              className="h-12 min-w-0 rounded-2xl border border-border bg-surface-2 px-3 font-semibold"
            >
              <option value="">Pick a witness…</option>
              {people.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.display_name}
                </option>
              ))}
            </select>
            <Button
              loading={pending}
              disabled={!witness}
              onClick={() => start(async () => setMsg(await claimMission(mission.mission_id, witness)))}
            >
              Claim
            </Button>
          </div>
          {msg.error ? <p className="text-sm text-accent">{msg.error}</p> : null}
          {msg.success ? <p className="text-sm text-primary">{msg.success}</p> : null}
        </div>
      ) : null}
    </Card>
  );
}
