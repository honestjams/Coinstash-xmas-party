import { Suspense } from "react";
import { VotePicker } from "@/components/awards/vote-picker";
import { AutoRefresh } from "@/components/ui/auto-refresh";
import { Card, Eyebrow } from "@/components/ui/card";
import { PageEnter } from "@/components/ui/page-enter";
import { Skeleton } from "@/components/ui/skeleton";
import { getMe, getSettings } from "@/lib/data";

export default function AwardsPage() {
  return (
    <PageEnter>
      <section className="pt-4">
        <Eyebrow>The 2026 Stashies</Eyebrow>
        <h1 className="mt-2 font-display text-4xl font-extrabold leading-[1.05] tracking-tight">
          Cast your <span className="text-gold">votes</span> 🏆
        </h1>
      </section>
      <Suspense
        fallback={
          <div className="mt-6 space-y-3">
            <Skeleton className="h-28" />
            <Skeleton className="h-28" />
            <Skeleton className="h-28" />
          </div>
        }
      >
        <AwardsContent />
      </Suspense>
    </PageEnter>
  );
}

async function AwardsContent() {
  const [{ supabase, profile }, settings] = await Promise.all([getMe(), getSettings()]);
  const [{ data: awards }, { data: myVotes }, { data: people }, { data: winners }] = await Promise.all([
    supabase.from("awards").select("*").order("sort_order"),
    supabase.from("award_votes").select("award_id, nominee_id").eq("voter_id", profile.id),
    supabase.from("profiles").select("id, display_name").eq("status", "approved").neq("id", profile.id).order("display_name"),
    supabase.rpc("award_winners"),
  ]);

  const votingOpen = Boolean(settings?.awards_voting_open);
  const voteMap = new Map(myVotes?.map((v) => [v.award_id, v.nominee_id]));
  const winnerMap = new Map(winners?.map((w) => [w.award_id, w]));
  const openAwards = awards?.filter((a) => !a.revealed_at) ?? [];
  const votedCount = openAwards.filter((a) => voteMap.has(a.id)).length;
  const anyRevealed = (awards?.length ?? 0) > openAwards.length;

  return (
    <div className="mt-6 space-y-3">
      {/* Keep winners appearing live during the ceremony */}
      {anyRevealed || !votingOpen ? <AutoRefresh intervalMs={8000} /> : null}

      <Card className="flex items-center justify-between gap-3">
        <div>
          <p className="font-semibold">
            {votingOpen ? "🟢 Voting is open" : anyRevealed ? "🎤 The ceremony is on" : "🔒 Voting isn't open yet"}
          </p>
          <p className="text-sm text-muted">
            {votingOpen
              ? "One vote per award. You can change your mind until Josh closes voting."
              : anyRevealed
                ? "Winners appear below as they're announced."
                : "Josh will open voting on the day. Start plotting now."}
          </p>
        </div>
        {votingOpen ? (
          <div className="shrink-0 text-right">
            <p className="font-mono text-2xl font-bold tabular-nums text-primary">
              {votedCount}/{openAwards.length}
            </p>
            <p className="font-mono text-[10px] uppercase tracking-wider text-muted">voted</p>
          </div>
        ) : null}
      </Card>

      {awards?.map((a) => {
        const w = winnerMap.get(a.id);
        return (
          <Card key={a.id} className={a.revealed_at ? "border-gold/50" : undefined}>
            <div className="flex items-start gap-3">
              <span className="text-4xl leading-none">{a.emoji}</span>
              <div className="min-w-0 flex-1">
                <h2 className="font-display text-xl font-bold leading-tight">{a.title}</h2>
                <p className="mt-0.5 text-sm text-muted">{a.description}</p>
              </div>
            </div>
            {a.revealed_at ? (
              <div className="mt-3 rounded-2xl bg-gold/10 p-3">
                <p className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-gold">
                  {w && w.winner_names.length > 1 ? "Joint winners" : "Winner"}
                </p>
                <p className="mt-0.5 font-display text-2xl font-extrabold">
                  {w ? w.winner_names.join(" & ") : "No votes 🤷"}
                </p>
              </div>
            ) : votingOpen ? (
              <VotePicker awardId={a.id} people={people ?? []} currentNomineeId={voteMap.get(a.id) ?? null} />
            ) : voteMap.has(a.id) ? (
              <p className="mt-3 text-sm font-semibold text-primary">✓ You voted</p>
            ) : null}
          </Card>
        );
      })}
    </div>
  );
}
