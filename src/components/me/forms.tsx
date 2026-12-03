"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { FormMessage, Input, Label } from "@/components/ui/field";
import { saveProfile, updatePassword } from "@/app/(app)/actions";

export function ProfileForm({ name }: { name: string }) {
  const [state, action, pending] = useActionState(saveProfile, {});
  return (
    <form action={action} className="space-y-3">
      <div>
        <Label htmlFor="display_name">Display name</Label>
        <Input id="display_name" name="display_name" defaultValue={name} maxLength={60} required />
      </div>
      <FormMessage tone={state.error ? "error" : "success"} key={state.error ?? state.success}>
        {state.error ?? state.success}
      </FormMessage>
      <Button type="submit" variant="secondary" loading={pending} className="w-full">
        Save
      </Button>
    </form>
  );
}

export function PasswordForm({ cta = "Update password" }: { cta?: string }) {
  const [state, action, pending] = useActionState(updatePassword, {});
  return (
    <form action={action} className="space-y-3">
      <div>
        <Label htmlFor="password">New password</Label>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={8}
          placeholder="8+ characters"
          required
        />
      </div>
      <FormMessage tone={state.error ? "error" : "success"} key={state.error ?? state.success}>
        {state.error ?? state.success}
      </FormMessage>
      <Button type="submit" loading={pending} className="w-full">
        {cta}
      </Button>
    </form>
  );
}
