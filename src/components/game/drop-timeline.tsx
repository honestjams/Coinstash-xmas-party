import Link from "next/link";
import { StatusChip } from "@/components/game/status-chip";
import { dropStatus, fmtTime } from "@/lib/time";
import { cn } from "@/lib/utils";
import type { Drop } from "@/types/database";

export function dropHref(d: Pick<Drop, "kind" | "slug">) {
  if (d.kind === "bingo") return "/bingo";
  if (d.kind === "missions") return "/missions";
  return `/drops/${d.slug}`;
}

/** The day's schedule. `now` is passed in so the server renders a stable snapshot. */
export function DropTimeline({ drops, now, doneIds }: { drops: Drop[]; now: number; doneIds: Set<number> }) {
  return (
    <ol className="relative space-y-2 before:absolute before:bottom-4 before:left-[1.35rem] before:top-4 before:w-px before:bg-border">
      {drops.map((d) => {
        const status = dropStatus(d, now);
        const done = doneIds.has(d.id);
        return (
          <li key={d.id}>
            <Link
              href={dropHref(d)}
              className={cn(
                "relative flex items-center gap-3 rounded-2xl border bg-surface p-3 transition-colors",
                status === "open" ? "border-primary/50 shadow-[0_8px_24px_-12px_var(--glow)]" : "border-border",
                (status === "closed" || status === "settled") && "opacity-70",
              )}
            >
              <span
                className={cn(
                  "relative grid size-11 shrink-0 place-items-center rounded-full text-xl",
                  status === "open" ? "bg-primary/15" : "bg-surface-2",
                )}
              >
                {d.emoji}
                {done ? (
                  <span className="absolute -bottom-0.5 -right-0.5 grid size-5 place-items-center rounded-full bg-primary text-[11px] text-primary-fg">
                    ✓
                  </span>
                ) : null}
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2">
                  <span className="truncate font-semibold">{d.title}</span>
                </span>
                <span className="block font-mono text-xs text-muted">
                  {fmtTime(d.opens_at)}
                  {d.closes_at ? `–${fmtTime(d.closes_at)}` : ""}
                </span>
              </span>
              <StatusChip status={status} />
            </Link>
          </li>
        );
      })}
    </ol>
  );
}
