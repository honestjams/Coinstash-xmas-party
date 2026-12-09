import { cn } from "@/lib/utils";
import type { AutoAwards } from "@/types/database";

const AWARDS: { key: keyof AutoAwards; emoji: string; title: string; unit: (v: number) => string }[] = [
  { key: "top_stasher", emoji: "🏆", title: "Top Stasher", unit: (v) => `${v.toLocaleString()} sats` },
  { key: "quiz_master", emoji: "🧠", title: "Quiz Master", unit: (v) => `${v.toLocaleString()} pts` },
  { key: "bingo_champion", emoji: "📸", title: "Bingo Champion", unit: (v) => `${v} square${v === 1 ? "" : "s"}` },
  { key: "mission_impossible", emoji: "🕵️", title: "Mission Impossible", unit: (v) => `${v} mission${v === 1 ? "" : "s"}` },
  { key: "oracle", emoji: "🔮", title: "Oracle", unit: (v) => `guessed $${Number(v).toLocaleString()}` },
];

export function AutoAwardsGrid({ awards, xl = false }: { awards: AutoAwards | null; xl?: boolean }) {
  return (
    <div className={cn("grid grid-cols-2 gap-2", xl && "gap-[0.8vw]")}>
      {AWARDS.map((a) => {
        const v = awards?.[a.key];
        return (
          <div key={a.key} className={cn("rounded-2xl border border-border bg-surface p-3", xl && "flex items-center gap-[0.8vw] p-[0.8vw]")}>
            <p className={cn("text-2xl", xl && "text-[2vw]")}>{a.emoji}</p>
            <div className="min-w-0">
              <p className={cn("font-mono text-[10px] font-bold uppercase tracking-wider text-muted", xl && "text-[0.9vw]")}>{a.title}</p>
              <p className={cn("truncate font-semibold", xl && "text-[1.2vw]")}>{v ? v.name : "Up for grabs"}</p>
              {v ? <p className={cn("text-xs text-muted", xl && "text-[0.9vw]")}>{a.unit(v.value)}</p> : null}
            </div>
          </div>
        );
      })}
    </div>
  );
}
