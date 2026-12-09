import Link from "next/link";
import { Suspense } from "react";
import { AutoAwardsGrid } from "@/components/game/auto-awards";
import { LeaderboardList } from "@/components/game/leaderboard-list";
import { AutoRefresh } from "@/components/ui/auto-refresh";
import { Card, Eyebrow } from "@/components/ui/card";
import { PageEnter } from "@/components/ui/page-enter";
import { Skeleton } from "@/components/ui/skeleton";
import { getMe } from "@/lib/data";
import { fmtTime } from "@/lib/time";
import { cn } from "@/lib/utils";
import type { AutoAwards } from "@/types/database";

export default function LeaderboardPage() {
  return (
    <PageEnter>
      <section className="pt-4">
        <Eyebrow>Order book</Eyebrow>
        <h1 className="mt-2 font-display text-4xl font-extrabold leading-[1.05] tracking-tight">
          Sats <span className="text-gold">leaderboard</span> 📈
        </h1>
      </section>
      <Suspense fallback={<Skeleton className="mt-6 h-96" />}>
        <Board />
      </Suspense>
    </PageEnter>
  );
}

async function Board() {
  const { supabase, profile } = await getMe();
  const [{ data: rows }, { data: awards }, { data: ledger }] = await Promise.all([
    supabase.rpc("sats_leaderboard", { p_limit: 200 }),
    supabase.rpc("auto_awards"),
    supabase
      .from("sats_ledger")
      .select("id, amount, reason, created_at")
      .eq("user_id", profile.id)
      .order("created_at", { ascending: false })
      .limit(50),
  ]);
  const me = rows?.find((r) => r.user_id === profile.id);

  return (
    <div className="mt-6 space-y-4">
      <AutoRefresh intervalMs={15000} />
      <Card>
        <LeaderboardList rows={(rows ?? []).filter((r) => r.sats !== 0 || r.user_id === profile.id)} myId={profile.id} />
        {!rows?.some((r) => r.sats !== 0) ? (
          <p className="mt-2 text-center text-sm text-muted">Nobody&apos;s stacked any sats yet. Market opens 10am Thursday.</p>
        ) : null}
        <p className="mt-3 text-xs text-muted">Quiz points count as 1 sat per 10 points.</p>
      </Card>

      <section>
        <h2 className="mb-2 font-display text-xl font-bold">Trophy cabinet</h2>
        <AutoAwardsGrid awards={awards as AutoAwards | null} />
      </section>

      <Card>
        <h2 className="font-display text-lg font-bold">Your transactions</h2>
        {me?.quiz_sats ? (
          <p className="mt-1 text-sm text-muted">+{me.quiz_sats.toLocaleString()} from the quiz</p>
        ) : null}
        {ledger?.length ? (
          <ul className="mt-2 divide-y divide-border">
            {ledger.map((l) => (
              <li key={l.id} className="flex items-center gap-3 py-2 text-sm">
                <span className="w-14 shrink-0 font-mono text-xs text-muted">{fmtTime(l.created_at)}</span>
                <span className="flex-1">{l.reason}</span>
                <span className={cn("font-mono font-bold tabular-nums", l.amount < 0 ? "text-accent" : "text-gold")}>
                  {l.amount > 0 ? "+" : ""}
                  {l.amount.toLocaleString()}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-muted">
            Nothing yet. Check <Link href="/" className="font-semibold text-primary">today&apos;s drops</Link>.
          </p>
        )}
      </Card>
    </div>
  );
}
