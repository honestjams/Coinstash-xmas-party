import { Suspense } from "react";
import { MissionCard } from "@/components/game/mission-card";
import { WitnessInbox } from "@/components/game/witness-inbox";
import { AutoRefresh } from "@/components/ui/auto-refresh";
import { Card, Eyebrow } from "@/components/ui/card";
import { PageEnter } from "@/components/ui/page-enter";
import { Skeleton } from "@/components/ui/skeleton";
import { getMe } from "@/lib/data";
import { fmtTime } from "@/lib/time";
import type { MyMissions } from "@/types/database";

export default function MissionsPage() {
  return (
    <PageEnter>
      <section className="pt-4">
        <Eyebrow>Classified · Eyes only</Eyebrow>
        <h1 className="mt-2 font-display text-4xl font-extrabold leading-[1.05] tracking-tight">
          Secret <span className="text-primary">missions</span> 🕵️
        </h1>
        <p className="mt-2 text-muted">
          Pull one off in front of someone, then name them as your witness. They confirm, you get paid. Don&apos;t tell
          anyone what your missions are.
        </p>
      </section>
      <Suspense fallback={<div className="mt-6 space-y-3"><Skeleton className="h-40" /><Skeleton className="h-40" /></div>}>
        <Missions />
      </Suspense>
    </PageEnter>
  );
}

async function Missions() {
  const { supabase, profile } = await getMe();
  const [{ data }, { data: people }] = await Promise.all([
    supabase.rpc("missions_mine"),
    supabase.from("profiles").select("id, display_name").eq("status", "approved").neq("id", profile.id).order("display_name"),
  ]);
  const m = data as MyMissions | null;
  if (!m) return null;

  if (!m.open && m.missions.length === 0) {
    return (
      <Card className="mt-6 text-center">
        <p className="text-5xl">🔒</p>
        <p className="mt-2 font-display text-xl font-bold">Missions unlock at {fmtTime(m.opens_at) || "the party"}</p>
        <p className="text-sm text-muted">You&apos;ll get three. Come back then.</p>
      </Card>
    );
  }

  const done = m.missions.filter((x) => x.status === "confirmed").length;
  return (
    <div className="mt-6 space-y-3">
      <AutoRefresh intervalMs={15000} />
      {m.to_confirm.length ? <WitnessInbox items={m.to_confirm} /> : null}
      <p className="font-mono text-sm text-muted">
        {done}/{m.missions.length} complete{!m.open ? " · missions are closed" : ""}
      </p>
      {m.missions.map((mission, i) => (
        <MissionCard key={mission.mission_id} mission={mission} people={people ?? []} open={m.open} index={i + 1} />
      ))}
    </div>
  );
}
