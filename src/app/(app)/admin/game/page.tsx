import Link from "next/link";
import { Suspense } from "react";
import {
  DeleteSatsButton,
  DropControls,
  GiveSatsForm,
  RemovePhotoButton,
  SettleForm,
} from "@/components/admin/game-controls";
import { PhotoGrid } from "@/components/bingo/photo-grid";
import { StatusChip } from "@/components/game/status-chip";
import { Card } from "@/components/ui/card";
import { PageEnter } from "@/components/ui/page-enter";
import { Skeleton } from "@/components/ui/skeleton";
import { getAdmin } from "@/lib/data";
import { getWall } from "@/lib/photos";
import { dropStatus, fmtTime, requestNow } from "@/lib/time";
import { cn } from "@/lib/utils";

export default function AdminGamePage() {
  return (
    <PageEnter>
      <Suspense fallback={<Skeleton className="mt-4 h-96" />}>
        <GameAdmin />
      </Suspense>
    </PageEnter>
  );
}

async function GameAdmin() {
  const { supabase } = await getAdmin();
  const [{ data: drops }, { data: people }, { data: ledger }, { data: missions }, { data: entryRows }, photos] =
    await Promise.all([
      supabase.from("drops").select("*").order("sort_order"),
      supabase.from("profiles").select("id, display_name").eq("status", "approved").order("display_name"),
      supabase
        .from("sats_ledger")
        .select("id, user_id, amount, reason, source, created_at")
        .order("created_at", { ascending: false })
        .limit(40),
      supabase.rpc("mission_standings", { p_limit: 10 }),
      supabase.from("drop_entries").select("drop_id"),
      getWall(supabase, 60),
    ]);
  const names = new Map((people ?? []).map((p) => [p.id, p.display_name]));
  const entries = new Map<number, number>();
  for (const e of entryRows ?? []) entries.set(e.drop_id, (entries.get(e.drop_id) ?? 0) + 1);
  const now = requestNow();

  return (
    <div className="mt-4 space-y-4">
      <Card>
        <h2 className="font-display text-lg font-bold">Big screen</h2>
        <p className="mt-1 text-sm text-muted">Open these on the TV laptop and leave them running.</p>
        <div className="mt-3 grid grid-cols-3 gap-2 text-sm font-semibold">
          <Link href="/screen/leaderboard" target="_blank" className="rounded-xl border border-border p-2 text-center">📈 Leaderboard</Link>
          <Link href="/screen/quiz" target="_blank" className="rounded-xl border border-border p-2 text-center">🧠 Quiz</Link>
          <Link href="/screen/awards" target="_blank" className="rounded-xl border border-border p-2 text-center">🏆 Awards</Link>
        </div>
      </Card>

      <section className="space-y-3">
        <h2 className="font-display text-xl font-bold">Today&apos;s drops</h2>
        <p className="text-sm text-muted">
          Times are Brisbane time. Drops open and close on their own. Use the buttons to run early or late.
        </p>
        {(drops ?? []).map((d) => {
          const status = dropStatus(d, now);
          return (
            <Card key={d.id}>
              <div className="flex items-start gap-3">
                <span className="text-2xl">{d.emoji}</span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <h3 className="truncate font-bold">{d.title}</h3>
                    <StatusChip status={status} />
                  </div>
                  <p className="text-xs text-muted">
                    {fmtTime(d.opens_at)}–{fmtTime(d.closes_at)}
                    {d.kind === "guess" || d.kind === "seed" || d.kind === "checkin" || d.kind === "airdrop"
                      ? ` · ${entries.get(d.id) ?? 0} ${entries.get(d.id) === 1 ? "entry" : "entries"}`
                      : ""}
                    {d.kind === "manual" ? " · hand out sats below" : ""}
                  </p>
                </div>
              </div>
              <DropControls key={`${d.opens_at}|${d.closes_at}`} drop={d} />
              {d.kind === "guess" && (status === "closed" || status === "settled") ? <SettleForm drop={d} /> : null}
              {d.kind === "guess" && status !== "closed" && status !== "settled" ? (
                <p className="mt-2 text-xs text-muted">Close it to enter the real answer and pay out.</p>
              ) : null}
            </Card>
          );
        })}
      </section>

      <Card>
        <h2 className="font-display text-lg font-bold">Give or take sats</h2>
        <p className="mb-3 mt-1 text-sm text-muted">For Diamond Hands, HODL Check, or anything you see on the day.</p>
        <GiveSatsForm people={people ?? []} />
      </Card>

      <Card>
        <h2 className="font-display text-lg font-bold">Recent transactions</h2>
        {ledger?.length ? (
          <ul className="mt-2 divide-y divide-border">
            {ledger.map((l) => (
              <li key={l.id} className="flex items-center gap-2 py-2 text-sm">
                <span className="w-12 shrink-0 font-mono text-xs text-muted">{fmtTime(l.created_at)}</span>
                <span className="min-w-0 flex-1">
                  <span className="font-semibold">{names.get(l.user_id) ?? "Someone"}</span>{" "}
                  <span className="text-muted">{l.reason}</span>
                </span>
                <span className={cn("font-mono font-bold tabular-nums", l.amount < 0 ? "text-accent" : "text-gold")}>
                  {l.amount > 0 ? "+" : ""}
                  {l.amount.toLocaleString()}
                </span>
                {l.source === "admin" ? <DeleteSatsButton id={l.id} /> : null}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-muted">No sats moved yet.</p>
        )}
      </Card>

      <Card>
        <h2 className="font-display text-lg font-bold">Secret missions</h2>
        {missions?.length ? (
          <ul className="mt-2 space-y-1 text-sm">
            {missions.map((m) => (
              <li key={m.user_id} className="flex justify-between">
                <span>{m.display_name}</span>
                <span className="font-mono text-muted">
                  {m.confirmed} done · {m.claimed} waiting
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-muted">No missions completed yet.</p>
        )}
      </Card>

      <section>
        <h2 className="font-display text-xl font-bold">Bingo photos</h2>
        <p className="text-sm text-muted">Removing a photo also takes back the sats for that square.</p>
        <PhotoGrid
          photos={photos}
          action={(p) => <RemovePhotoButton userId={p.user_id} promptId={p.prompt_id} />}
        />
      </section>
    </div>
  );
}
