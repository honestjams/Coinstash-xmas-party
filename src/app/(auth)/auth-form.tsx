"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { FormMessage, Input, Label } from "@/components/ui/field";
import type { AuthState } from "./actions";

type Mode = "login" | "signup" | "forgot";

export function AuthForm({
  mode,
  action,
  next,
  initialError,
}: {
  mode: Mode;
  action: (state: AuthState, formData: FormData) => Promise<AuthState>;
  next?: string;
  initialError?: string;
}) {
  const [state, formAction, pending] = useActionState(action, {
    error: initialError,
  });

  if (state.success && mode !== "login") {
    return (
      <div className="space-y-4">
        <div className="text-5xl">📬</div>
        <FormMessage tone="success">{state.success}</FormMessage>
        <Link href="/login" className="inline-block font-semibold text-primary">
          Back to log in →
        </Link>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-4">
      {next ? <input type="hidden" name="next" value={next} /> : null}

      {mode === "signup" ? (
        <div>
          <Label htmlFor="display_name">Your name</Label>
          <Input
            id="display_name"
            name="display_name"
            autoComplete="name"
            placeholder="Satoshi Nakamoto"
            maxLength={60}
            required
          />
        </div>
      ) : null}

      <div>
        <Label htmlFor="email">Work email</Label>
        <Input
          id="email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder="you@coinstash.com.au"
          defaultValue={state.email}
          pattern="^[A-Za-z0-9._%+\-]+@[Cc][Oo][Ii][Nn][Ss][Tt][Aa][Ss][Hh]\.[Cc][Oo][Mm]\.[Aa][Uu]$"
          title="Use your @coinstash.com.au email"
          required
        />
      </div>

      {mode !== "forgot" ? (
        <div>
          <div className="flex items-baseline justify-between">
            <Label htmlFor="password">Password</Label>
            {mode === "login" ? (
              <Link href="/forgot-password" className="text-sm font-semibold text-muted hover:text-primary">
                Forgot?
              </Link>
            ) : null}
          </div>
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete={mode === "signup" ? "new-password" : "current-password"}
            minLength={mode === "signup" ? 8 : undefined}
            placeholder={mode === "signup" ? "8+ characters" : "••••••••"}
            required
          />
        </div>
      ) : null}

      <FormMessage key={state.error}>{state.error}</FormMessage>

      <Button type="submit" loading={pending} className="w-full">
        {mode === "login" ? "Log in" : mode === "signup" ? "Join the party" : "Send reset link"}
      </Button>
    </form>
  );
}
