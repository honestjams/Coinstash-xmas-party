"use client";

import { useEffect, useState } from "react";

const PARTY = new Date("2026-12-11T10:00:00+10:00").getTime();

function parts(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return {
    d: Math.floor(s / 86400),
    h: Math.floor((s % 86400) / 3600),
    m: Math.floor((s % 3600) / 60),
    s: s % 60,
  };
}

export function Countdown() {
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  const live = now !== null && now >= PARTY;
  const t = parts(now === null ? 0 : PARTY - now);
  const cells: [string, number][] = [
    ["Days", t.d],
    ["Hrs", t.h],
    ["Min", t.m],
    ["Sec", t.s],
  ];

  if (live) {
    return (
      <p className="font-display text-3xl font-extrabold text-primary">
        🟢 Market&apos;s open. The party is LIVE.
      </p>
    );
  }

  return (
    <div className="grid grid-cols-4 gap-2" aria-label="Countdown to the party">
      {cells.map(([label, value]) => (
        <div key={label} className="rounded-2xl border border-border bg-surface-2 py-3 text-center">
          <div className="font-mono text-3xl font-bold tabular-nums">
            {now === null ? "--" : String(value).padStart(2, "0")}
          </div>
          <div className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.18em] text-muted">
            {label}
          </div>
        </div>
      ))}
    </div>
  );
}
