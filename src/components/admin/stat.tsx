export function Stat({ label, value, tone }: { label: string; value: number | string; tone?: string }) {
  return (
    <div className="rounded-2xl bg-surface-2 p-3">
      <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-muted">{label}</p>
      <p className={`mt-1 font-mono text-2xl font-bold tabular-nums ${tone ?? ""}`}>{value}</p>
    </div>
  );
}
