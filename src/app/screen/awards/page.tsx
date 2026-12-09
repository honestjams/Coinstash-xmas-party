import { Suspense } from "react";
import { RevealStage } from "@/components/awards/reveal-stage";
import { AutoRefresh } from "@/components/ui/auto-refresh";
import { getMe, getSettings } from "@/lib/data";

export default function ScreenAwardsPage() {
  return (
    <Suspense fallback={null}>
      <ScreenAwards />
    </Suspense>
  );
}

async function ScreenAwards() {
  const [{ supabase }, settings] = await Promise.all([getMe(), getSettings()]);
  const [{ data: awards }, { data: winners }, { data: turnout }] = await Promise.all([
    supabase.from("awards").select("*").order("sort_order"),
    supabase.rpc("award_winners"),
    supabase.rpc("award_turnout"),
  ]);
  const revealed = (awards ?? [])
    .filter((a) => a.revealed_at)
    .sort((a, b) => (a.revealed_at! < b.revealed_at! ? 1 : -1));
  const latest = revealed[0];
  const totalVotes = turnout?.reduce((s, t) => s + t.votes, 0) ?? 0;

  return (
    <>
      <AutoRefresh intervalMs={2000} />
      <header className="flex items-center justify-between">
        <p className="font-display text-[3vh] font-extrabold">
          🏆 The 2026 <span className="text-gold">Stashies</span>
        </p>
        <p className="font-mono text-[2vh] text-muted">
          {revealed.length}/{awards?.length ?? 0} revealed
        </p>
      </header>

      {latest ? (
        <RevealStage
          key={latest.id}
          award={{
            id: latest.id,
            emoji: latest.emoji,
            title: latest.title,
            description: latest.description,
            winners: winners?.find((w) => w.award_id === latest.id)?.winner_names ?? [],
            votes: winners?.find((w) => w.award_id === latest.id)?.votes ?? 0,
          }}
        />
      ) : (
        <div className="flex flex-1 flex-col items-center justify-center text-center">
          <p className="text-[14vh] leading-none">🏆</p>
          <h1 className="mt-[3vh] font-display text-[8vh] font-extrabold leading-tight tracking-tight">
            The awards are <span className="text-gold">coming up</span>
          </h1>
          <p className="mt-[2vh] text-[3vh] text-muted">
            {settings?.awards_voting_open
              ? "Voting is OPEN. Get your votes in at coinstash-xmas.vercel.app/awards"
              : "Voting is closed. Sit tight."}
          </p>
          <p className="mt-[4vh] font-mono text-[4vh] font-bold text-primary tabular-nums">
            {totalVotes} votes cast
          </p>
        </div>
      )}
    </>
  );
}
