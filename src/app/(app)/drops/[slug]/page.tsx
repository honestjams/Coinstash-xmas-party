import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { ClaimDrop } from "@/components/game/claim-drop";
import { GuessForm } from "@/components/game/guess-form";
import { SeedGame } from "@/components/game/seed-game";
import { StatusChip } from "@/components/game/status-chip";
import { AutoRefresh } from "@/components/ui/auto-refresh";
import { Card, Eyebrow } from "@/components/ui/card";
import { PageEnter } from "@/components/ui/page-enter";
import { Skeleton } from "@/components/ui/skeleton";
import { getMe } from "@/lib/data";
import { dropStatus, fmtTime, requestNow } from "@/lib/time";
import { cn } from "@/lib/utils";
import type { DropResults } from "@/types/database";

export default function DropPage({ params }: PageProps<"/drops/[slug]">) {
  return (
    <PageEnter>
      <Link href="/" className="mt-2 inline-flex min-h-11 items-center text-sm font-semibold text-muted">
        ← All drops
      </Link>
      <Suspense fallback={<Skeleton className="mt-2 h-96" />}>
        <Drop params={params} />
      </Suspense>
    </PageEnter>
  );
}

const fmtNum = (n: number, unit: string) =>
  unit === "AUD" ? `$${Number(n).toLocaleString("en-AU")}` : `${Number(n).toLocaleString("en-AU")}${unit ? ` ${unit}` : ""}`;

const RECALL_WINDOW_MS = 3 * 60_000;
const MEMORISE_MS = 30_000;

async function Drop({ params }: { params: PageProps<"/drops/[slug]">["params"] }) {
  const { slug } = await params;
  const { supabase, profile } = await getMe();
  const { data: drop } = await supabase.from("drops").select("*").eq("slug", slug).maybeSingle();
  if (!drop) notFound();
  if (drop.kind === "bingo") redirect("/bingo");
  if (drop.kind === "missions") redirect("/missions");

  const [{ data: entry }, { data: res }] = await Promise.all([
    supabase.from("drop_entries").select("*").eq("drop_id", drop.id).eq("user_id", profile.id).maybeSingle(),
    supabase.rpc("drop_results", { p_drop_id: drop.id }),
  ]);
  const results = res as DropResults | null;
  const now = requestNow();
  const status = dropStatus(drop, now);
  const payload = (entry?.payload ?? {}) as { outcome?: string; words?: string[]; answer?: string[]; started_at?: string };
  const startedAgo = payload.started_at ? now - new Date(payload.started_at).getTime() : null;

  return (
    <>
      <AutoRefresh intervalMs={status === "open" ? 20000 : 30000} />
      <section className="pt-2">
        <div className="flex items-center gap-2">
          <Eyebrow>
            Drop · {fmtTime(drop.opens_at)}
            {drop.closes_at ? `–${fmtTime(drop.closes_at)}` : ""}
          </Eyebrow>
          <StatusChip status={status} />
        </div>
        <h1 className="mt-2 font-display text-4xl font-extrabold leading-[1.05] tracking-tight">
          {drop.title} {drop.emoji}
        </h1>
        <p className="mt-2 text-muted">{drop.blurb}</p>
      </section>

      <Card className="mt-6">
        {status === "upcoming" ? (
          <div className="py-4 text-center">
            <p className="text-5xl">⏳</p>
            <p className="mt-2 font-display text-xl font-bold">Opens at {fmtTime(drop.opens_at)}</p>
            <p className="text-sm text-muted">This page will unlock by itself.</p>
          </div>
        ) : drop.kind === "manual" ? (
          <div className="py-4 text-center">
            <p className="text-5xl">{drop.emoji}</p>
            <p className="mt-2 font-display text-xl font-bold">This one happens in real life</p>
            <p className="text-sm text-muted">Josh hands out the Sats. They&apos;ll show up on the leaderboard.</p>
          </div>
        ) : drop.kind === "checkin" || drop.kind === "airdrop" ? (
          status === "open" || entry ? (
            <ClaimDrop
              dropId={drop.id}
              kind={drop.kind}
              claimed={entry ? { outcome: payload.outcome ?? "airdrop", amount: entry.score ?? 0 } : null}
            />
          ) : (
            <Closed />
          )
        ) : drop.kind === "guess" ? (
          status === "open" ? (
            <GuessForm dropId={drop.id} unit={drop.unit} current={entry?.guess ?? null} />
          ) : (
            <div className="py-2 text-center">
              {entry?.guess != null ? (
                <>
                  <p className="text-sm text-muted">Your guess</p>
                  <p className="font-mono text-3xl font-bold">{fmtNum(entry.guess, drop.unit)}</p>
                </>
              ) : (
                <p className="font-semibold text-muted">You didn&apos;t get a guess in.</p>
              )}
              {status === "closed" ? <p className="mt-2 text-sm text-muted">Guesses are locked. Results soon 👀</p> : null}
            </div>
          )
        ) : drop.kind === "seed" ? (
          entry?.score != null ? (
            <SeedGame
              dropId={drop.id}
              previous={{ correct: entry.score, words: payload.words ?? [], answer: payload.answer ?? [] }}
            />
          ) : status === "open" || (startedAgo !== null && startedAgo < RECALL_WINDOW_MS) ? (
            <SeedGame
              dropId={drop.id}
              previous={null}
              resumeRecall={startedAgo !== null && startedAgo > MEMORISE_MS}
            />
          ) : (
            <Closed />
          )
        ) : null}
      </Card>

      {results ? <Results kind={drop.kind} unit={drop.unit} results={results} settled={Boolean(drop.settled_at)} /> : null}
    </>
  );
}

function Closed() {
  return (
    <div className="py-4 text-center">
      <p className="text-5xl">🔒</p>
      <p className="mt-2 font-display text-xl font-bold">This drop has closed</p>
    </div>
  );
}

function Results({ kind, unit, results, settled }: { kind: string; unit: string; results: DropResults; settled: boolean }) {
  if (kind === "airdrop") {
    const t = results.tally ?? {};
    const cells: [string, string, number][] = [
      ["🪂", "Airdropped", t.airdrop ?? 0],
      ["🐋", "Whales", t.whale ?? 0],
      ["🧶", "Rugged", t.rug ?? 0],
    ];
    return (
      <Card className="mt-3">
        <h2 className="font-display text-lg font-bold">On-chain data 📊</h2>
        <div className="mt-2 grid grid-cols-3 gap-2 text-center">
          {cells.map(([e, l, n]) => (
            <div key={l} className="rounded-2xl bg-surface-2 p-3">
              <p className="text-2xl">{e}</p>
              <p className="font-mono text-xl font-bold">{n}</p>
              <p className="text-xs text-muted">{l}</p>
            </div>
          ))}
        </div>
      </Card>
    );
  }
  if (kind === "checkin") {
    return <p className="mt-3 text-center text-sm text-muted">{results.entries} blocks mined so far ⛏️</p>;
  }
  if (kind === "manual") return null;

  const top = results.top ?? [];
  return (
    <Card className="mt-3">
      <div className="flex items-baseline justify-between">
        <h2 className="font-display text-lg font-bold">{top.length ? "Results 🏁" : "Entries"}</h2>
        <span className="font-mono text-sm text-muted">{results.entries} in</span>
      </div>
      {kind === "guess" && settled && results.answer != null ? (
        <p className="mt-1 text-sm">
          The answer was <strong className="font-mono text-primary">{fmtNum(results.answer, unit)}</strong>
        </p>
      ) : null}
      {top.length ? (
        <ol className="mt-3 space-y-1">
          {top.map((r, i) => {
            const rank = r.rank ?? i + 1;
            return (
              <li key={i} className={cn("flex items-center gap-3 rounded-xl px-2 py-1.5", r.is_me && "bg-primary/10")}>
                <span className="w-7 font-mono text-sm font-bold text-muted">
                  {rank <= 3 ? ["🥇", "🥈", "🥉"][rank - 1] : rank}
                </span>
                <span className="flex-1 truncate font-semibold">{r.display_name}</span>
                <span className="font-mono text-sm tabular-nums">
                  {kind === "seed" ? `${r.value}/12` : fmtNum(r.value, unit)}
                </span>
              </li>
            );
          })}
        </ol>
      ) : (
        <p className="mt-2 text-sm text-muted">Results appear once the drop {kind === "guess" ? "is settled" : "closes"}.</p>
      )}
    </Card>
  );
}
