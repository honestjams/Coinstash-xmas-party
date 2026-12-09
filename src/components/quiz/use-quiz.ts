"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { QuizCurrent } from "@/types/database";

export type LeaderRow = { user_id: string; display_name: string; points: number; correct: number };

/**
 * Polls the live quiz state straight from Supabase (no server round-trip).
 * Polling every ~1.5s is plenty for a ~30-person room and much simpler
 * than managing realtime channels. Pauses while the tab is hidden.
 */
export function useQuiz({ intervalMs = 1500, withLeaderboard = false } = {}) {
  const [supabase] = useState(createClient);
  const [data, setData] = useState<QuizCurrent | null>(null);
  const [leaderboard, setLeaderboard] = useState<LeaderRow[]>([]);
  const [error, setError] = useState<string>();
  const [offsetMs, setOffsetMs] = useState(0);

  const refetch = useCallback(async () => {
    const { data: q, error: e } = await supabase.rpc("quiz_current");
    if (e) {
      setError(e.message);
      return;
    }
    const cur = q as unknown as QuizCurrent;
    setError(undefined);
    setOffsetMs(new Date(cur.server_now).getTime() - Date.now());
    setData(cur);
    if (withLeaderboard || cur.phase === "reveal" || cur.phase === "finished") {
      const { data: lb } = await supabase.rpc("quiz_leaderboard", { p_limit: 50 });
      if (lb) setLeaderboard(lb);
    }
  }, [supabase, withLeaderboard]);

  useEffect(() => {
    let alive = true;
    const tick = () => {
      if (alive && document.visibilityState === "visible") void refetch();
    };
    tick();
    const id = setInterval(tick, intervalMs);
    document.addEventListener("visibilitychange", tick);
    return () => {
      alive = false;
      clearInterval(id);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [refetch, intervalMs]);

  return { data, leaderboard, error, offsetMs, refetch, supabase };
}

/** Seconds left on the current question, ticking smoothly between polls. */
export function useCountdown(endsAt: string | undefined, offsetMs: number) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(id);
  }, []);
  if (!endsAt) return 0;
  return Math.max(0, (new Date(endsAt).getTime() - (now + offsetMs)) / 1000);
}

export const OPTION_STYLES = [
  { shape: "▲", bg: "bg-[#ff4d5e]", ring: "ring-[#ff4d5e]" },
  { shape: "◆", bg: "bg-[#5b8cff]", ring: "ring-[#5b8cff]" },
  { shape: "●", bg: "bg-[#e0a800]", ring: "ring-[#e0a800]" },
  { shape: "■", bg: "bg-[#14b884]", ring: "ring-[#14b884]" },
];
