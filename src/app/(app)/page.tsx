import Link from "next/link";
import { Suspense } from "react";
import { DropTimeline } from "@/components/game/drop-timeline";
import { WitnessInbox } from "@/components/game/witness-inbox";
import { Countdown } from "@/components/home/countdown";
import { FeatureCard } from "@/components/home/feature-card";
import { AutoRefresh } from "@/components/ui/auto-refresh";
import { Card, Eyebrow } from "@/components/ui/card";
import { PageEnter } from "@/components/ui/page-enter";
import { Skeleton } from "@/components/ui/skeleton";
import { requestNow } from "@/lib/time";
import { getMe } from "@/lib/data";
import type { MyMissions } from "@/types/database";

const PARTY_START = new Date("2026-12-11T10:00:00+10:00").getTime();

export default function HomePage() {
  return (
    <PageEnter>
      <section className="pt-4">
        <Eyebrow>Coinstash Xmas Party · 2026</Eyebrow>
        <h1 className="mt-2 font-display text-4xl font-extrabold leading-[1.05] tracking-tight">
          <Suspense fallback={<>GM 👋</>}>
            <Greeting />
          </Suspense>
          <br />
          <span className="text-primary">WAGMI</span> this Christmas.
        </h1>
      </section>

      <Suspense
        fallback={
          <div className="mt-6 space-y-3">
            <Skeleton className="h-24" />
            <Skeleton className="h-64" />
          </div>
        }
      >
        <Today />
      </Suspense>

      <section className="mt-6 grid grid-cols-2 gap-3">
        <div className="col-span-2">
          <FeatureCard
            href="/santa"
            icon="🎁"
            title="Secret Santa"
            body="See who you're buying for and drop some hints on your wishlist."
            status="live"
          />
        </div>
        <FeatureCard href="/awards" icon="🏆" title="Awards" body="MVP, Slack Legend, Snack Bandit & more." status="live" />
        <FeatureCard href="/missions" icon="🕵️" title="Missions" body="Three secret missions. Get caught in the act." status="live" />
        <FeatureCard href="/wall" icon="🖼️" title="Photo Wall" body="Every bingo photo from the day." status="live" />
        <FeatureCard href="/leaderboard" icon="📈" title="Leaderboard" body="Every challenge earns Sats. Top Stasher wins." status="live" />
      </section>
    </PageEnter>
  );
}

async function Greeting() {
  const { profile } = await getMe();
  const first = profile.display_name.split(" ")[0];
  return <>GM, {first} 👋</>;
}

async function Today() {
  const { supabase, profile } = await getMe();
  const [{ data: drops }, { data: board }, { data: entries }, { data: missions }] = await Promise.all([
    supabase.from("drops").select("*").order("sort_order"),
    supabase.rpc("sats_leaderboard", { p_limit: 500 }),
    supabase.from("drop_entries").select("drop_id, guess, score").eq("user_id", profile.id),
    supabase.rpc("missions_mine"),
  ]);
  const now = requestNow();
  const rankIdx = board?.findIndex((r) => r.user_id === profile.id) ?? -1;
  const mySats = rankIdx >= 0 ? board![rankIdx]!.sats : 0;
  const doneIds = new Set((entries ?? []).filter((e) => e.guess !== null || e.score !== null).map((e) => e.drop_id));
  const m = missions as MyMissions | null;
  const beforeParty = now < PARTY_START;

  return (
    <>
      <AutoRefresh intervalMs={30000} />
      {beforeParty ? (
        <Card className="mt-6">
          <p className="mb-3 font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">
            Market opens · Thu 11 Dec · 10:00am
          </p>
          <Countdown />
        </Card>
      ) : null}

      <Link href="/leaderboard" className="mt-4 flex items-center justify-between rounded-3xl border border-border bg-surface p-4">
        <div>
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">Your stack</p>
          <p className="font-display text-3xl font-extrabold tabular-nums text-gold">
            {mySats.toLocaleString("en-AU")} <span className="text-lg">sats</span>
          </p>
        </div>
        <div className="text-right">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">Rank</p>
          <p className="font-display text-3xl font-extrabold tabular-nums">
            {mySats > 0 && rankIdx >= 0 ? `#${rankIdx + 1}` : "—"}
          </p>
        </div>
      </Link>

      {m?.to_confirm.length ? <WitnessInbox items={m.to_confirm} /> : null}

      <section className="mt-6">
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="font-display text-xl font-bold">Today&apos;s drops</h2>
          <span className="text-xs text-muted">Thu 11 Dec · Brisbane time</span>
        </div>
        <DropTimeline drops={drops ?? []} now={now} doneIds={doneIds} />
      </section>
    </>
  );
}
