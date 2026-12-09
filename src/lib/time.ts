import type { Drop } from "@/types/database";

/** Brisbane has no daylight saving, so it's always UTC+10. */
export const PARTY_TZ = "Australia/Brisbane";
const OFFSET = "+10:00";

export function fmtTime(iso: string | null | undefined) {
  if (!iso) return "";
  return new Intl.DateTimeFormat("en-AU", {
    timeZone: PARTY_TZ,
    hour: "numeric",
    minute: "2-digit",
  })
    .format(new Date(iso))
    .replace(" ", "")
    .toLowerCase();
}

export function fmtDayTime(iso: string | null | undefined) {
  if (!iso) return "";
  return new Intl.DateTimeFormat("en-AU", {
    timeZone: PARTY_TZ,
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(iso));
}

/** ISO → "YYYY-MM-DDTHH:mm" in Brisbane time, for <input type="datetime-local">. */
export function toLocalInput(iso: string | null | undefined) {
  if (!iso) return "";
  const d = new Date(new Date(iso).getTime() + 10 * 3600_000);
  return d.toISOString().slice(0, 16);
}

/** "YYYY-MM-DDTHH:mm" (Brisbane) → ISO with offset. Empty → null. */
export function fromLocalInput(v: string | null | undefined) {
  const s = (v ?? "").trim();
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(s)) return null;
  return `${s}:00${OFFSET}`;
}

export type DropStatus = "upcoming" | "open" | "closed" | "settled";

export function dropStatus(d: Pick<Drop, "opens_at" | "closes_at" | "settled_at">, now = Date.now()): DropStatus {
  if (d.settled_at) return "settled";
  if (now < new Date(d.opens_at).getTime()) return "upcoming";
  if (d.closes_at && now >= new Date(d.closes_at).getTime()) return "closed";
  return "open";
}

export const fmtSats = (n: number) => `${n.toLocaleString("en-AU")} sats`;

/** Request time for server components (they render once per request, so this is stable). */
export function requestNow() {
  return Date.now();
}
