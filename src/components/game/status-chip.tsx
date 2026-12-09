import { cn } from "@/lib/utils";
import type { DropStatus } from "@/lib/time";

const STYLE: Record<DropStatus, [string, string]> = {
  upcoming: ["Soon", "bg-surface-2 text-muted"],
  open: ["● Live", "bg-primary/15 text-primary"],
  closed: ["Closed", "bg-surface-2 text-muted"],
  settled: ["Settled", "bg-gold/15 text-gold"],
};

export function StatusChip({ status, className }: { status: DropStatus; className?: string }) {
  const [label, cls] = STYLE[status];
  return (
    <span
      className={cn(
        "shrink-0 rounded-full px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider",
        cls,
        className,
      )}
    >
      {label}
    </span>
  );
}
