"use client";

import { useActionState, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { FormMessage, Input, Label } from "@/components/ui/field";
import {
  closeDropNow,
  deleteSats,
  giveSats,
  openDropNow,
  removeBingoPhoto,
  settleDrop,
  unsettleDrop,
  updateDropTimes,
} from "@/app/(app)/admin/actions";
import type { ActionState } from "@/app/(app)/actions";
import { fromLocalInput, toLocalInput } from "@/lib/time";
import type { Drop } from "@/types/database";

function useRun() {
  const [pending, start] = useTransition();
  const [state, setState] = useState<ActionState>({});
  const run = (fn: () => Promise<ActionState>) => start(async () => setState(await fn()));
  return { pending, state, run };
}

function Msg({ state }: { state: ActionState }) {
  return (
    <FormMessage tone={state.error ? "error" : "success"} key={state.error ?? state.success}>
      {state.error ?? state.success}
    </FormMessage>
  );
}

/** Edit open/close times and force a drop open or closed. */
export function DropControls({ drop }: { drop: Drop }) {
  const [opens, setOpens] = useState(toLocalInput(drop.opens_at));
  const [closes, setCloses] = useState(toLocalInput(drop.closes_at));
  const { pending, state, run } = useRun();

  return (
    <div className="mt-3 space-y-2">
      <div className="grid grid-cols-2 gap-2">
        <Button className="min-h-10 px-2 text-sm" disabled={pending} onClick={() => run(() => openDropNow(drop.id, drop.closes_at))}>
          ▶ Open now
        </Button>
        <Button variant="danger" className="min-h-10 px-2 text-sm" disabled={pending} onClick={() => run(() => closeDropNow(drop.id, drop.opens_at))}>
          ■ Close now
        </Button>
      </div>
      <details className="group rounded-2xl border border-border px-3 py-2">
        <summary className="cursor-pointer text-sm font-semibold text-muted">Edit times</summary>
        <div className="mt-2 space-y-2">
          <div>
            <Label htmlFor={`o-${drop.id}`} className="text-xs">Opens</Label>
            <Input id={`o-${drop.id}`} type="datetime-local" value={opens} onChange={(e) => setOpens(e.target.value)} className="h-10 px-3 text-sm" />
          </div>
          <div>
            <Label htmlFor={`c-${drop.id}`} className="text-xs">Closes</Label>
            <Input id={`c-${drop.id}`} type="datetime-local" value={closes} onChange={(e) => setCloses(e.target.value)} className="h-10 px-3 text-sm" />
          </div>
          <Button
            variant="secondary"
            className="min-h-10 w-full text-sm"
            disabled={pending}
            onClick={() => run(() => updateDropTimes(drop.id, fromLocalInput(opens), fromLocalInput(closes)))}
          >
            Save times
          </Button>
        </div>
      </details>
      <Msg state={state} />
    </div>
  );
}

/** Enter the real answer for a guessing drop and pay out the closest guesses. */
export function SettleForm({ drop }: { drop: Drop }) {
  const [state, action, pending] = useActionState(settleDrop, {});
  const undo = useRun();
  return (
    <div className="mt-3 space-y-2 rounded-2xl border border-gold/40 bg-gold/5 p-3">
      <form action={action} className="flex items-end gap-2">
        <input type="hidden" name="drop_id" value={drop.id} />
        <div className="flex-1">
          <Label htmlFor={`a-${drop.id}`} className="text-xs">
            Real answer{drop.unit ? ` (${drop.unit})` : ""}
          </Label>
          <Input id={`a-${drop.id}`} name="answer" inputMode="decimal" defaultValue={drop.answer ?? ""} placeholder="e.g. 148250" className="h-10" />
        </div>
        <Button type="submit" loading={pending} className="min-h-10 text-sm">
          {drop.settled_at ? "Re-settle" : "Settle 💸"}
        </Button>
      </form>
      {drop.settled_at ? (
        <Button variant="ghost" className="min-h-9 w-full text-xs" disabled={undo.pending} onClick={() => undo.run(() => unsettleDrop(drop.id))}>
          Undo payouts
        </Button>
      ) : null}
      <Msg state={state} />
      <Msg state={undo.state} />
    </div>
  );
}

const QUICK = [
  { label: "💎 Diamond Hands", amount: 1000, reason: "Diamond Hands: longest without touching phone" },
  { label: "🧊 HODL Check", amount: 500, reason: "HODL Check: still holding" },
  { label: "🎤 Hype", amount: 250, reason: "Bonus from the house" },
  { label: "🪦 Rekt", amount: -250, reason: "Rekt by the house" },
];

export function GiveSatsForm({ people }: { people: { id: string; display_name: string }[] }) {
  const [state, action, pending] = useActionState(giveSats, {});
  const [amount, setAmount] = useState("500");
  const [reason, setReason] = useState("");
  return (
    <form action={action} className="space-y-3">
      <div>
        <Label htmlFor="give-user">Who</Label>
        <select
          id="give-user"
          name="user_id"
          defaultValue=""
          className="block h-12 w-full rounded-2xl border border-border bg-surface px-3 text-text"
        >
          <option value="" disabled>
            Pick someone…
          </option>
          {people.map((p) => (
            <option key={p.id} value={p.id}>
              {p.display_name}
            </option>
          ))}
        </select>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {QUICK.map((q) => (
          <button
            key={q.label}
            type="button"
            onClick={() => {
              setAmount(String(q.amount));
              setReason(q.reason);
            }}
            className="rounded-full border border-border px-3 py-1.5 text-xs font-semibold hover:border-primary/50"
          >
            {q.label}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-[7rem_1fr] gap-2">
        <div>
          <Label htmlFor="give-amount">Sats</Label>
          <Input id="give-amount" name="amount" inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value)} />
        </div>
        <div>
          <Label htmlFor="give-reason">Reason (they see this)</Label>
          <Input id="give-reason" name="reason" maxLength={120} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Best HODL face" />
        </div>
      </div>
      <Button type="submit" loading={pending} className="w-full">
        Send sats
      </Button>
      <Msg state={state} />
    </form>
  );
}

export function DeleteSatsButton({ id }: { id: number }) {
  const { pending, run } = useRun();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => run(() => deleteSats(id))}
      className="rounded-lg px-2 py-1 text-xs font-semibold text-accent hover:bg-accent/10 disabled:opacity-50"
      aria-label="Delete this transaction"
    >
      Undo
    </button>
  );
}

export function RemovePhotoButton({ userId, promptId }: { userId: string; promptId: number }) {
  const [confirm, setConfirm] = useState(false);
  const { pending, state, run } = useRun();
  if (state.success) return <p className="mt-1 text-xs text-muted">Removed</p>;
  return confirm ? (
    <div className="mt-1 flex gap-1">
      <button type="button" className="text-xs text-muted" onClick={() => setConfirm(false)}>
        Cancel
      </button>
      <button
        type="button"
        disabled={pending}
        onClick={() => run(() => removeBingoPhoto(userId, promptId))}
        className="ml-auto rounded-lg bg-accent px-2 py-1 text-xs font-semibold text-white disabled:opacity-50"
      >
        Remove + take sats
      </button>
    </div>
  ) : (
    <button type="button" onClick={() => setConfirm(true)} className="mt-1 text-xs font-semibold text-accent">
      Remove
    </button>
  );
}
