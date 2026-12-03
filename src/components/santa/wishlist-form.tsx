"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { FormMessage, Textarea } from "@/components/ui/field";
import { saveWishlist } from "@/app/(app)/actions";

export function WishlistForm({ initial }: { initial: string }) {
  const [state, action, pending] = useActionState(saveWishlist, {});
  return (
    <form action={action} className="space-y-3">
      <Textarea
        name="wishlist"
        rows={5}
        maxLength={2000}
        defaultValue={initial}
        placeholder={"e.g. Hardware wallet, hot sauce, anything Collingwood, a mug that says 'I survived the bear market'"}
      />
      <FormMessage tone={state.error ? "error" : "success"} key={state.error ?? state.success}>
        {state.error ?? state.success}
      </FormMessage>
      <Button type="submit" variant="secondary" loading={pending} className="w-full">
        Save wishlist
      </Button>
    </form>
  );
}
