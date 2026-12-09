import { Suspense } from "react";
import { DrawButton, SettingsForm } from "@/components/admin/admin-forms";
import { Stat } from "@/components/admin/stat";
import { Card } from "@/components/ui/card";
import { PageEnter } from "@/components/ui/page-enter";
import { Skeleton } from "@/components/ui/skeleton";
import { getAdmin, getSettings } from "@/lib/data";
import type { SantaSummary } from "@/types/database";

export default function AdminSantaPage() {
  return (
    <PageEnter>
      <Suspense fallback={<Skeleton className="mt-4 h-96" />}>
        <SantaAdmin />
      </Suspense>
    </PageEnter>
  );
}

async function SantaAdmin() {
  const [{ supabase }, settings] = await Promise.all([getAdmin(), getSettings()]);
  const { data: summaryRaw } = await supabase.rpc("santa_summary");
  const summary = summaryRaw as unknown as SantaSummary | null;
  const drawnAt = summary?.drawn_at
    ? new Date(summary.drawn_at).toLocaleString("en-AU", {
        timeZone: "Australia/Brisbane",
        dateStyle: "medium",
        timeStyle: "short",
      })
    : null;
  const needsReshuffle =
    Boolean(drawnAt) && ((summary?.missing_from_draw.length ?? 0) > 0 || (summary?.broken_links ?? 0) > 0);

  return (
    <div className="mt-4 space-y-4">
      <Card>
        <h2 className="font-display text-xl font-bold">🎁 Secret Santa</h2>
        <p className="mt-1 text-sm text-muted">
          {drawnAt ? `Drawn ${drawnAt}.` : "Not drawn yet."} Only approved staff are included. You
          can&apos;t see who has whom, so your own surprise is safe too.
        </p>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <Stat label="In the draw" value={summary?.opted_in ?? 0} />
          <Stat
            label="Gifts ready"
            value={`${summary?.gifts_ready ?? 0}/${summary?.paired ?? 0}`}
            tone="text-primary"
          />
        </div>
        {needsReshuffle ? (
          <p className="mt-3 rounded-xl bg-gold/10 px-3 py-2 text-sm text-gold">
            ⚠️ The draw is out of date
            {summary && summary.missing_from_draw.length > 0
              ? `: ${summary.missing_from_draw.join(", ")} ${summary.missing_from_draw.length === 1 ? "isn't" : "aren't"} in it`
              : ""}
            {summary && summary.broken_links > 0
              ? `${summary.missing_from_draw.length ? " and" : ":"} ${summary.broken_links} ${summary.broken_links === 1 ? "person has" : "people have"} no Santa because an account was deleted`
              : ""}
            . Reshuffle to fix it.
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
    </div>
  );
}
