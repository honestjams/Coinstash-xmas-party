import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AutoRefresh } from "@/components/ui/auto-refresh";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getMeAnyStatus } from "@/lib/data";
import { signOut } from "@/app/(app)/actions";

export default function PendingPage() {
  return (
    <Suspense fallback={<Skeleton className="h-72" />}>
      <PendingContent />
    </Suspense>
  );
}

async function PendingContent() {
  const { profile } = await getMeAnyStatus();
  if (profile.status === "approved") redirect("/");

  return (
    <>
      <AutoRefresh intervalMs={10000} />
      <h1 className="font-display text-4xl font-extrabold leading-tight tracking-tight">
        Order <span className="text-gold">pending</span> ⏳
      </h1>
      <p className="mt-3 text-muted">
        Thanks {profile.display_name.split(" ")[0]}! Your account is in the queue. Josh checks
        every sign-up to keep randoms out.
      </p>
      <Card className="mt-8 space-y-2">
        <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">
          Signed up as
        </p>
        <p className="font-semibold">{profile.email}</p>
        <p className="text-sm text-muted">
          This page refreshes by itself. Once you&apos;re approved you&apos;ll go straight in. In a
          hurry? Give Josh a nudge on Slack.
        </p>
      </Card>
      <form action={signOut} className="mt-6">
        <Button type="submit" variant="ghost" className="w-full">
          Log out
        </Button>
      </form>
    </>
  );
}
