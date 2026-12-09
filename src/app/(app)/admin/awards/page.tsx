import Link from "next/link";
import { Suspense } from "react";
import { RevealControls, VotingToggle } from "@/components/admin/awards-controls";
import { AutoRefresh } from "@/components/ui/auto-refresh";
import { Card } from "@/components/ui/card";
import { PageEnter } from "@/components/ui/page-enter";
import { Skeleton } from "@/components/ui/skeleton";
import { getAdmin, getSettings } from "@/lib/data";

export default function AdminAwardsPage() {
  return (
    <PageEnter>
      <Suspense fallback={<Skeleton className="mt-4 h-96" />}>
        <AwardsAdmin />
      </Suspense>
    </PageEnter>
  );
}

async function AwardsAdmin() {
  const [{ supabase }, settings] = await Promise.all([getAdmin(), getSettings()]);
  const [{ data: awards }, { data: turnout }, { data: winners }, { count: staffCount }] = await Promise.all([
    supabase.from("awards").select("*").order("sort_order"),
    supabase.rpc("award_turnout"),
    supabase.rpc("award_winners"),
    supabase.from("profiles").select("id", { count: "exact", head: true }).eq("status", "approved"),
  ]);
  const votes = new Map(turnout?.map((t) => [t.award_id, t.votes]));
  const winnerMap = new Map(winners?.map((w) => [w.award_id, w]));
  const next = awards?.find((a) => !a.revealed_at);
  const revealedCount = awards?.filter((a) => a.revealed_at).length ?? 0;

  return (
    <div className="mt-4 space-y-4">
      <AutoRefresh intervalMs={10000} />
      <Card>
        <VotingToggle open={Boolean(settings?.awards_voting_open)} />
      </Card>

      <Card>
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-bold">🥁 Ceremony</h2>
          <Link href="/screen/awards" target="_blank" className="text-sm font-semibold text-primary">
            Open big screen ↗
          </Link>
        </div>
        <p className="mb-3 mt-1 text-sm text-muted">
          Put the big screen on the TV, then reveal one award at a time. Nobody, you included, sees a
          winner before it&apos;s revealed.
        </p>
        <RevealControls nextTitle={next ? `${next.emoji} ${next.title}` : null} revealedCount={revealedCount} />
      </Card>

      <Card>
        <h2 className="font-display text-xl font-bold">🗳️ Turnout</h2>
        <p className="mt-1 text-sm text-muted">Votes per award, out of {staffCount ?? 0} approved staff.</p>
        <ul className="mt-3 space-y-2">
          {awards?.map((a) => {
            const n = votes.get(a.id) ?? 0;
            const pct = staffCount ? Math.round((n / staffCount) * 100) : 0;
            const w = winnerMap.get(a.id);
            return (
              <li key={a.id}>
                <div className="flex items-baseline justify-between gap-2 text-sm">
                  <span className="truncate font-semibold">
                    {a.emoji} {a.title}
                  </span>
                  <span className="shrink-0 font-mono tabular-nums text-muted">{n}</span>
                </div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-surface-2">
                  <div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
                </div>
                {a.revealed_at ? (
                  <p className="mt-1 text-xs font-semibold text-gold">
                    🏆 {w ? w.winner_names.join(" & ") : "No votes"}
                  </p>
                ) : null}
              </li>
            );
          })}
        </ul>
      </Card>
    </div>
  );
}
