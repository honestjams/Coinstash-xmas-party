import { Suspense } from "react";
import { notFound } from "next/navigation";
import { DrawButton, SettingsForm } from "@/components/admin/admin-forms";
import { ResetPasswordButton } from "@/components/admin/reset-password-button";
import { Avatar } from "@/components/ui/avatar";
import { Card, Eyebrow } from "@/components/ui/card";
import { PageEnter } from "@/components/ui/page-enter";
import { Skeleton } from "@/components/ui/skeleton";
import { getMe, getSettings } from "@/lib/data";
import type { SantaSummary } from "@/types/database";

export default function AdminPage() {
  return (
    <PageEnter>
      <section className="pt-4">
        <Eyebrow>Admin · Trading desk</Eyebrow>
        <h1 className="mt-2 font-display text-4xl font-extrabold tracking-tight">Control room</h1>
      </section>
      <Suspense fallback={<Skeleton className="mt-6 h-96" />}>
        <AdminContent />
      </Suspense>
    </PageEnter>
  );
}

function Stat({ label, value, tone }: { label: string; value: number | string; tone?: string }) {
  return (
    <div className="rounded-2xl bg-surface-2 p-3">
      <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-muted">{label}</p>
      <p className={`mt-1 font-mono text-2xl font-bold tabular-nums ${tone ?? ""}`}>{value}</p>
    </div>
  );
}

async function AdminContent() {
  const [{ supabase, profile }, settings] = await Promise.all([getMe(), getSettings()]);
  if (profile.role !== "admin") notFound();

  const [{ data: summaryRaw }, { data: staff }] = await Promise.all([
    supabase.rpc("santa_summary"),
    supabase
      .from("profiles")
      .select("id, display_name, email, santa_opt_in, wishlist")
      .order("display_name"),
  ]);
  const summary = summaryRaw as unknown as SantaSummary | null;
  const drawnAt = summary?.drawn_at
    ? new Date(summary.drawn_at).toLocaleString("en-AU", {
        timeZone: "Australia/Brisbane",
        dateStyle: "medium",
        timeStyle: "short",
      })
    : null;

  return (
    <div className="mt-6 space-y-4">
      <Card>
        <h2 className="font-display text-xl font-bold">🎁 Secret Santa</h2>
        <p className="mt-1 text-sm text-muted">
          {drawnAt ? `Drawn ${drawnAt}.` : "Not drawn yet."} You can&apos;t see who has whom. That
          keeps your own surprise safe too.
        </p>
        <div className="mt-4 grid grid-cols-3 gap-2">
          <Stat label="Signed up" value={staff?.length ?? 0} />
          <Stat label="Opted in" value={summary?.opted_in ?? 0} />
          <Stat label="Gifts ready" value={`${summary?.gifts_ready ?? 0}/${summary?.paired ?? 0}`} tone="text-primary" />
        </div>
        {drawnAt && summary && summary.missing_from_draw.length > 0 ? (
          <p className="mt-3 rounded-xl bg-gold/10 px-3 py-2 text-sm text-gold">
            ⚠️ Not in the draw yet: {summary.missing_from_draw.join(", ")}. Reshuffle to include them.
          </p>
        ) : null}
        <div className="mt-4">
          <DrawButton alreadyDrawn={Boolean(drawnAt)} optedIn={summary?.opted_in ?? 0} />
        </div>
      </Card>

      <Card>
        <h2 className="mb-3 font-display text-xl font-bold">⚙️ Santa settings</h2>
        <SettingsForm budget={settings?.santa_budget ?? ""} note={settings?.santa_note ?? ""} />
      </Card>

      <Card>
        <h2 className="font-display text-xl font-bold">👥 Staff ({staff?.length ?? 0})</h2>
        <p className="mb-3 mt-1 text-sm text-muted">
          Email confirmation is off, so check this list before the draw. Anyone you don&apos;t recognise shouldn&apos;t be here.
        </p>
        <ul className="divide-y divide-border">
          {staff?.map((p) => (
            <li key={p.id} className="py-2.5">
              <div className="flex items-center gap-3">
              <Avatar name={p.display_name} className="size-9 text-xs" />
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{p.display_name}</p>
                <p className="truncate text-xs text-muted">{p.email}</p>
              </div>
              <span className="text-xs text-muted" title="Wishlist">{p.wishlist.trim() ? "📝" : ""}</span>
              <span
                className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
                  p.santa_opt_in ? "bg-primary/15 text-primary" : "bg-surface-2 text-muted"
                }`}
              >
                {p.santa_opt_in ? "In" : "Out"}
              </span>
              </div>
              {p.id !== profile.id ? <ResetPasswordButton userId={p.id} name={p.display_name} /> : null}
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
