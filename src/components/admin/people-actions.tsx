"use client";

import { useState, useTransition } from "react";
import { approveUser, deleteUser, unblockEmail } from "@/app/(app)/admin/actions";
import { cn } from "@/lib/utils";

function SmallButton({
  className,
  ...props
}: React.ComponentProps<"button">) {
  return (
    <button
      type="button"
      className={cn(
        "min-h-11 rounded-xl px-3 text-sm font-semibold transition active:scale-95 disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}

export function PendingActions({ userId, name }: { userId: string; name: string }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string>();
  const [confirmReject, setConfirmReject] = useState(false);

  return (
    <div className="mt-2">
      {!confirmReject ? (
        <div className="grid grid-cols-2 gap-2">
          <SmallButton
            disabled={pending}
            className="border border-border text-accent"
            onClick={() => setConfirmReject(true)}
          >
            ✕ Reject
          </SmallButton>
          <SmallButton
            disabled={pending}
            className="bg-primary text-primary-fg"
            onClick={() =>
              start(async () => {
                const r = await approveUser(userId);
                setError(r.error);
              })
            }
          >
            ✓ Approve
          </SmallButton>
        </div>
      ) : (
        <div className="flex items-center gap-2 rounded-xl bg-accent/10 p-2 text-sm">
          <span className="flex-1">Delete {name} and block this email?</span>
          <SmallButton className="text-muted" onClick={() => setConfirmReject(false)}>
            Cancel
          </SmallButton>
          <SmallButton
            disabled={pending}
            className="bg-accent text-white"
            onClick={() =>
              start(async () => {
                const r = await deleteUser(userId, true);
                setError(r.error);
              })
            }
          >
            {pending ? "…" : "Reject"}
          </SmallButton>
        </div>
      )}
      {error ? <p className="mt-1 text-sm text-accent">{error}</p> : null}
    </div>
  );
}

export function DeleteUserButton({ userId, name }: { userId: string; name: string }) {
  const [pending, start] = useTransition();
  const [open, setOpen] = useState(false);
  const [block, setBlock] = useState(true);
  const [error, setError] = useState<string>();

  if (!open) {
    return (
      <SmallButton className="px-2 text-xs text-muted hover:text-accent" onClick={() => setOpen(true)}>
        Delete
      </SmallButton>
    );
  }

  return (
    <div className="mt-2 w-full space-y-2 rounded-xl bg-accent/10 p-3 text-sm">
      <p>
        Delete <strong>{name}</strong>? This removes their account, wishlist, votes and quiz
        scores. If the Santa draw has run, you&apos;ll need to reshuffle.
      </p>
      <label className="flex min-h-11 items-center gap-2">
        <input type="checkbox" checked={block} onChange={(e) => setBlock(e.target.checked)} className="size-5 accent-[var(--accent)]" />
        Also block this email from signing up again
      </label>
      <div className="grid grid-cols-2 gap-2">
        <SmallButton className="border border-border" onClick={() => setOpen(false)}>
          Cancel
        </SmallButton>
        <SmallButton
          disabled={pending}
          className="bg-accent text-white"
          onClick={() =>
            start(async () => {
              const r = await deleteUser(userId, block);
              setError(r.error);
            })
          }
        >
          {pending ? "Deleting…" : "Delete"}
        </SmallButton>
      </div>
      {error ? <p className="text-accent">{error}</p> : null}
    </div>
  );
}

export function UnblockButton({ email }: { email: string }) {
  const [pending, start] = useTransition();
  return (
    <SmallButton
      disabled={pending}
      className="px-2 text-xs text-muted hover:text-primary"
      onClick={() => start(async () => void (await unblockEmail(email)))}
    >
      {pending ? "…" : "Unblock"}
    </SmallButton>
  );
}
