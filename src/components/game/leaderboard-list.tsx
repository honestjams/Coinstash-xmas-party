import { Avatar } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import type { LeaderRow } from "@/types/database";

export function LeaderboardList({ rows, myId, size = "md" }: { rows: LeaderRow[]; myId?: string; size?: "md" | "xl" }) {
  const xl = size === "xl";
  return (
    <ol className={cn("space-y-1.5", xl && "space-y-[1.2vh]")}>
      {rows.map((r, i) => (
        <li
          key={r.user_id}
          className={cn(
            "flex items-center gap-3 rounded-2xl px-3 py-2",
            r.user_id === myId ? "bg-primary/10 ring-1 ring-primary/40" : i < 3 ? "bg-surface-2" : "",
            xl && "gap-[1.2vw] px-[1.2vw] py-[1vh]",
          )}
        >
          <span className={cn("w-8 text-center font-mono font-bold text-muted", xl && "w-[3vw] text-[2.2vw]")}>
            {i < 3 ? ["🥇", "🥈", "🥉"][i] : i + 1}
          </span>
          <Avatar name={r.display_name} className={cn(xl && "size-[3.6vw] text-[1.4vw]")} />
          <span className={cn("flex-1 truncate font-semibold", xl && "text-[2vw]")}>{r.display_name}</span>
          <span className={cn("font-mono font-bold tabular-nums text-gold", xl && "text-[2.2vw]")}>
            {r.sats.toLocaleString("en-AU")}
          </span>
        </li>
      ))}
    </ol>
  );
}
