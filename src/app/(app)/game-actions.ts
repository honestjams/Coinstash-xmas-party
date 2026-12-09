"use server";

import { refresh } from "next/cache";
import { getMe } from "@/lib/data";
import type { BingoSubmitResult } from "@/types/database";
import type { ActionState } from "./actions";

/** Turn a Postgres exception into the friendly message we raised. */
const msg = (e: { message: string } | null) => e?.message ?? "Something went wrong. Try again.";

export async function claimDrop(dropId: number): Promise<ActionState & { outcome?: string; amount?: number }> {
  const { supabase } = await getMe();
  const { data, error } = await supabase.rpc("drop_claim", { p_drop_id: dropId });
  if (error) return { error: msg(error) };
  refresh();
  return data as { outcome: string; amount: number };
}

export async function submitGuess(_: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase } = await getMe();
  const dropId = Number(formData.get("drop_id"));
  const raw = String(formData.get("guess") ?? "").replace(/[$,\s]/g, "");
  const guess = Number(raw);
  if (!raw || !Number.isFinite(guess)) return { error: "Enter a number." };
  const { error } = await supabase.rpc("drop_submit_guess", { p_drop_id: dropId, p_guess: guess });
  if (error) return { error: msg(error) };
  refresh();
  return { success: "Locked in 🔒 You can change it until the drop closes." };
}

export async function seedStart(dropId: number) {
  const { supabase } = await getMe();
  const { data, error } = await supabase.rpc("drop_seed_start", { p_drop_id: dropId });
  if (error) return { error: msg(error) };
  return data as { words: string[]; started_at: string; server_now: string };
}

export async function seedSubmit(dropId: number, words: string[]) {
  const { supabase } = await getMe();
  const { data, error } = await supabase.rpc("drop_seed_submit", { p_drop_id: dropId, p_words: words });
  if (error) return { error: msg(error) };
  refresh();
  return data as { correct: number; amount: number; words: string[] };
}

export async function submitBingo(promptId: number, path: string): Promise<{ error?: string; result?: BingoSubmitResult }> {
  const { supabase } = await getMe();
  const { data, error } = await supabase.rpc("bingo_submit", { p_prompt_id: promptId, p_path: path });
  if (error) {
    // Don't leave an orphaned upload behind.
    await supabase.storage.from("bingo").remove([path]);
    return { error: msg(error) };
  }
  const result = data as BingoSubmitResult;
  if (result.old_path && result.old_path !== path) {
    await supabase.storage.from("bingo").remove([result.old_path]);
  }
  return { result };
}

export async function claimMission(missionId: number, witnessId: string): Promise<ActionState> {
  const { supabase } = await getMe();
  if (!witnessId) return { error: "Pick who saw you do it." };
  const { error } = await supabase.rpc("mission_claim", { p_mission_id: missionId, p_witness_id: witnessId });
  if (error) return { error: msg(error) };
  refresh();
  return { success: "Sent! Your witness just needs to confirm." };
}

export async function confirmMission(userId: string, missionId: number, ok: boolean): Promise<ActionState> {
  const { supabase } = await getMe();
  const { error } = await supabase.rpc("mission_confirm", { p_user_id: userId, p_mission_id: missionId, p_ok: ok });
  if (error) return { error: msg(error) };
  refresh();
  return { success: ok ? "Confirmed ✅" : "Marked as not done" };
}
