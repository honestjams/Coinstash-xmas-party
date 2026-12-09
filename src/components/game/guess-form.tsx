"use client";

import { useActionState } from "react";
import { submitGuess } from "@/app/(app)/game-actions";
import { Button } from "@/components/ui/button";
import { FormMessage, Input, Label } from "@/components/ui/field";

export function GuessForm({ dropId, unit, current }: { dropId: number; unit: string; current: number | null }) {
  const [state, action, pending] = useActionState(submitGuess, {});
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="drop_id" value={dropId} />
      <div>
        <Label htmlFor="guess">Your guess{unit ? ` (${unit})` : ""}</Label>
        <Input
          id="guess"
          name="guess"
          inputMode="decimal"
          autoComplete="off"
          placeholder={unit === "AUD" ? "e.g. 152000" : "e.g. 420"}
          defaultValue={current ?? ""}
          className="font-mono text-2xl"
          required
        />
      </div>
      <FormMessage tone={state.error ? "error" : "success"} key={state.error ?? state.success}>
        {state.error ?? state.success}
      </FormMessage>
      <Button type="submit" loading={pending} className="w-full">
        {current !== null ? "Update my guess" : "Lock it in 🔒"}
      </Button>
    </form>
  );
}
