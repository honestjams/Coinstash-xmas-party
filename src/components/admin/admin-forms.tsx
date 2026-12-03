"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { FormMessage, Input, Label, Textarea } from "@/components/ui/field";
import { runDraw, saveSettings } from "@/app/(app)/actions";

export function DrawButton({ alreadyDrawn, optedIn }: { alreadyDrawn: boolean; optedIn: number }) {
  const [state, action, pending] = useActionState(runDraw, {});
  const [confirming, setConfirming] = useState(false);

  return (
    <form action={action} className="space-y-3" onSubmit={() => setConfirming(false)}>
      <input type="hidden" name="force" value={alreadyDrawn ? "true" : "false"} />
      {!confirming ? (
        <Button
          type="button"
          variant={alreadyDrawn ? "secondary" : "primary"}
          className="w-full"
          disabled={optedIn < 3}
          onClick={() => setConfirming(true)}
        >
          {alreadyDrawn ? "🔁 Reshuffle everyone" : `🎲 Run the draw (${optedIn} people)`}
        </Button>
      ) : (
        <div className="space-y-2 rounded-2xl border border-accent/40 bg-accent/5 p-3">
          <p className="text-sm font-semibold">
            {alreadyDrawn
              ? "This gives EVERYONE a new person. Anyone who's already bought a gift will need to start again. Sure?"
              : `Draw names for ${optedIn} people? Anyone who signs up afterwards won't be included unless you reshuffle.`}
          </p>
          <div className="grid grid-cols-2 gap-2">
            <Button type="button" variant="ghost" onClick={() => setConfirming(false)}>
              Cancel
            </Button>
            <Button type="submit" variant={alreadyDrawn ? "danger" : "primary"} loading={pending}>
              Yes, draw
            </Button>
          </div>
        </div>
      )}
      {optedIn < 3 ? <p className="text-sm text-muted">Need at least 3 people opted in.</p> : null}
      <FormMessage tone={state.error ? "error" : "success"} key={state.error ?? state.success}>
        {state.error ?? state.success}
      </FormMessage>
    </form>
  );
}

export function SettingsForm({ budget, note }: { budget: string; note: string }) {
  const [state, action, pending] = useActionState(saveSettings, {});
  return (
    <form action={action} className="space-y-3">
      <div>
        <Label htmlFor="santa_budget">Budget</Label>
        <Input id="santa_budget" name="santa_budget" defaultValue={budget} maxLength={40} />
      </div>
      <div>
        <Label htmlFor="santa_note">Note to everyone</Label>
        <Textarea id="santa_note" name="santa_note" defaultValue={note} rows={3} maxLength={500} />
      </div>
      <FormMessage tone={state.error ? "error" : "success"} key={state.error ?? state.success}>
        {state.error ?? state.success}
      </FormMessage>
      <Button type="submit" variant="secondary" loading={pending} className="w-full">
        Save settings
      </Button>
    </form>
  );
}
