"use client";

import { useState, useTransition } from "react";
import { adminResetPassword } from "@/app/(app)/actions";

export function ResetPasswordButton({ userId, name }: { userId: string; name: string }) {
  const [pending, start] = useTransition();
  const [result, setResult] = useState<{ password?: string; error?: string } | null>(null);
  const [confirming, setConfirming] = useState(false);

  if (result?.password) {
    return (
      <div className="mt-2 rounded-xl bg-gold/10 p-3 text-sm">
        <p>
          Temporary password for <strong>{name}</strong>. Send it to them privately:
        </p>
        <p className="mt-1 select-all font-mono text-base font-bold text-gold">{result.password}</p>
        <p className="mt-1 text-xs text-muted">They can change it under Me → Change password.</p>
      </div>
    );
  }

  if (!confirming) {
    return (
      <button
        type="button"
        onClick={() => setConfirming(true)}
        className="min-h-11 px-2 text-xs font-semibold text-muted hover:text-accent"
      >
        Reset password
      </button>
    );
  }

  return (
    <div className="mt-2 flex items-center gap-2 text-sm">
      <span className="flex-1">Reset {name}&apos;s password?</span>
      <button type="button" onClick={() => setConfirming(false)} className="min-h-11 px-2 font-semibold text-muted">
        Cancel
      </button>
      <button
        type="button"
        disabled={pending}
        onClick={() => start(async () => setResult(await adminResetPassword(userId)))}
        className="min-h-11 rounded-xl bg-accent px-3 font-semibold text-white disabled:opacity-50"
      >
        {pending ? "…" : "Reset"}
      </button>
      {result?.error ? <span className="text-accent">{result.error}</span> : null}
    </div>
  );
}
