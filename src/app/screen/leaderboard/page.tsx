import { Suspense } from "react";
import { AutoAwardsGrid } from "@/components/game/auto-awards";
import { LeaderboardList } from "@/components/game/leaderboard-list";
import { AutoRefresh } from "@/components/ui/auto-refresh";
import { getMe } from "@/lib/data";
import { getWall } from "@/lib/photos";
import { dropStatus, fmtTime, requestNow } from "@/lib/time";
import type { AutoAwards } from "@/types/database";

export default function ScreenLeaderboard() {
  return (
    <Suspense fallback={<p className="m-auto font-mono text-muted">Loading the order book…</p>}>
      <Screen />
    </Suspense>
  );
}

async function Screen() {
  const { supabase } = await getMe();
  const [{ data: rows }, { data: awards }, { data: drops }, photos] = await Promise.all([
    supabase.rpc("sats_leaderboard", { p_limit: 10 }),
    supabase.rpc("auto_awards"),
    supabase.from("drops").select("*").order("sort_order"),
    getWall(supabase, 6),
  ]);
  const now = requestNow();
  const live = (drops ?? []).filter((d) => dropStatus(d, now) === "open" && d.kind !== "bingo" && d.kind !== "missions");
  const next = (drops ?? []).find((d) => dropStatus(d, now) === "upcoming");

  return (
    <div className="grid flex-1 grid-cols-[1.4fr_1fr] gap-[3vw]">
      <AutoRefresh intervalMs={8000} />
      <section>
        <h1 className="font-display text-[3.4vw] font-extrabold leading-none">
          Sats <span className="text-gold">leaderboard</span>
        </h1>
        <p className="mt-[0.8vh] font-mono text-[1.1vw] text-muted">coinstash-xmas.vercel.app · play along on your phone</p>
        <div className="mt-[2.5vh]">
          <LeaderboardList rows={(rows ?? []).filter((r) => r.sats !== 0)} size="xl" />
          {!rows?.some((r) => r.sats !== 0) ? (
            <p className="mt-[4vh] text-center text-[1.8vw] text-muted">No sats stacked yet. Grab your Genesis Block!</p>
          ) : null}
        </div>
      </section>
      <aside className="flex flex-col gap-[2vh]">
        <div className="rounded-3xl border border-primary/40 bg-surface p-[1.5vw]">
          <p className="font-mono text-[0.9vw] font-bold uppercase tracking-[0.2em] text-primary">Live now</p>
          {live.length ? (
            live.map((d) => (
              <p key={d.id} className="mt-[0.6vh] text-[1.7vw] font-bold">
                {d.emoji} {d.title} <span className="font-mono text-[1.1vw] text-muted">until {fmtTime(d.closes_at)}</span>
              </p>
            ))
          ) : (
            <p className="mt-[0.6vh] text-[1.4vw] text-muted">Nothing right now</p>
          )}
          {next ? (
            <p className="mt-[1.2vh] text-[1.2vw] text-muted">
              Next: {next.emoji} {next.title} at {fmtTime(next.opens_at)}
            </p>
          ) : null}
        </div>
        <AutoAwardsGrid awards={awards as AutoAwards | null} xl />
        {photos.length ? (
          <div className="grid grid-cols-3 gap-[0.6vw]">
            {photos.map((p) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={`${p.user_id}-${p.prompt_id}`} src={p.url} alt="" className="aspect-square w-full rounded-xl object-cover" />
            ))}
          </div>
        ) : null}
      </aside>
    </div>
  );
}
