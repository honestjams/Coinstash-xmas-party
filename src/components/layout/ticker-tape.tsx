const TICKERS: [string, number][] = [
  ["$SANTA", 24.6],
  ["$GRINCH", -66.6],
  ["$RUDOLPH", 9.1],
  ["$EGGNOG", 4.2],
  ["$PRAWN", 3.3],
  ["$PAVLOVA", 7.7],
  ["$COAL", -12.0],
  ["$STASH", 420.69],
  ["$ELF", 1.2],
  ["$BAUBLE", -0.5],
  ["$SNOW", -100.0],
  ["$HODL", 25.12],
];

function Row() {
  return (
    <div className="flex shrink-0 items-center gap-6 pr-6">
      {TICKERS.map(([sym, pct]) => (
        <span key={sym} className="flex items-center gap-1.5 whitespace-nowrap">
          <span className="text-text/80">{sym}</span>
          <span className={pct >= 0 ? "text-primary" : "text-accent"}>
            {pct >= 0 ? "▲" : "▼"} {Math.abs(pct).toFixed(2)}%
          </span>
        </span>
      ))}
    </div>
  );
}

/** Festive market ticker — the app's signature header element. */
export function TickerTape() {
  return (
    <div
      aria-hidden
      className="overflow-hidden border-b border-border bg-surface/80 py-1.5 font-mono text-[11px] font-semibold backdrop-blur"
    >
      <div className="flex w-max animate-ticker">
        <Row />
        <Row />
      </div>
    </div>
  );
}
