"use server";

import { refresh } from "next/cache";
import { getAdmin } from "@/lib/data";
import type { ActionState } from "../actions";

// ---------- People ----------------------------------------------------------

export async function approveUser(userId: string): Promise<ActionState> {
  const { supabase } = await getAdmin();
  const { error } = await supabase.rpc("admin_approve_user", { p_user_id: userId });
  if (error) return { error: error.message };
  refresh();
  return { success: "Approved ✅" };
}

export async function deleteUser(userId: string, block: boolean): Promise<ActionState> {
  const { supabase } = await getAdmin();
  const { error } = await supabase.rpc("admin_delete_user", { p_user_id: userId, p_block: block });
  if (error) return { error: error.message };
  refresh();
  return { success: block ? "Deleted and blocked 🚫" : "Deleted" };
}

export async function unblockEmail(email: string): Promise<ActionState> {
  const { supabase } = await getAdmin();
  const { error } = await supabase.from("blocked_emails").delete().eq("email", email);
  if (error) return { error: error.message };
  refresh();
  return { success: "Unblocked" };
}

// ---------- Awards ----------------------------------------------------------

export async function setVotingOpen(open: boolean): Promise<ActionState> {
  const { supabase } = await getAdmin();
  const { error } = await supabase
    .from("app_settings")
    .update({ awards_voting_open: open })
    .eq("id", true);
  if (error) return { error: error.message };
  refresh();
  return { success: open ? "Voting is open 🗳️" : "Voting closed 🔒" };
}

export async function revealNextAward(): Promise<ActionState> {
  const { supabase } = await getAdmin();
  const { error } = await supabase.rpc("reveal_next_award");
  if (error) return { error: error.message };
  refresh();
  return { success: "Revealed! 🏆" };
}

export async function resetAwardReveals(): Promise<ActionState> {
  const { supabase } = await getAdmin();
  const { error } = await supabase.rpc("reset_award_reveals");
  if (error) return { error: error.message };
  refresh();
  return { success: "All awards hidden again." };
}

// ---------- Quiz ------------------------------------------------------------

export async function quizHost(
  action: "start" | "reveal" | "finish" | "reset",
  questionId?: number,
): Promise<ActionState> {
  const { supabase } = await getAdmin();
  const { error } = await supabase.rpc("quiz_host", {
    p_action: action,
    ...(questionId ? { p_question_id: questionId } : {}),
  });
  if (error) return { error: error.message };
  refresh();
  return {};
}

export async function saveQuestion(_: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase } = await getAdmin();
  const id = Number(formData.get("id") || 0);
  const options = [0, 1, 2, 3]
    .map((i) => String(formData.get(`option_${i}`) ?? "").trim())
    .filter(Boolean);
  const correctRaw = Number(formData.get("correct_index"));
  const prompt = String(formData.get("prompt") ?? "").trim();
  const round = Math.min(20, Math.max(1, Number(formData.get("round")) || 1));
  const roundTitle = String(formData.get("round_title") ?? "").trim() || `Round ${round}`;
  const position = Number(formData.get("position")) || 0;
  const timeLimit = Math.min(120, Math.max(5, Number(formData.get("time_limit_s")) || 20));

  if (!prompt) return { error: "Question can't be empty." };
  if (options.length < 2) return { error: "Add at least 2 answers." };
  if (!(correctRaw >= 0 && correctRaw < options.length)) {
    return { error: "Pick which answer is correct (and make sure it isn't blank)." };
  }

  const row = {
    prompt: prompt.slice(0, 300),
    options: options.map((o) => o.slice(0, 120)),
    correct_index: correctRaw,
    round,
    round_title: roundTitle.slice(0, 60),
    position,
    time_limit_s: timeLimit,
  };

  const { error } = id
    ? await supabase.from("quiz_questions").update(row).eq("id", id)
    : await supabase.from("quiz_questions").insert(row);
  if (error) return { error: error.message };
  refresh();
  return { success: id ? "Question updated." : "Question added." };
}

export async function deleteQuestion(id: number): Promise<ActionState> {
  const { supabase } = await getAdmin();
  const { error } = await supabase.from("quiz_questions").delete().eq("id", id);
  if (error) return { error: error.message };
  refresh();
  return { success: "Question deleted." };
}

// ---------- Game day --------------------------------------------------------

export async function updateDropTimes(id: number, opensAt: string | null, closesAt: string | null): Promise<ActionState> {
  const { supabase } = await getAdmin();
  if (!opensAt) return { error: "Opening time is required." };
  if (closesAt && new Date(closesAt) <= new Date(opensAt)) return { error: "Closing time must be after opening." };
  const { error } = await supabase.from("drops").update({ opens_at: opensAt, closes_at: closesAt }).eq("id", id);
  if (error) return { error: error.message };
  refresh();
  return { success: "Times saved." };
}

export async function openDropNow(id: number, closesAt: string | null): Promise<ActionState> {
  const { supabase } = await getAdmin();
  const now = new Date();
  // Keep the close time if it's still in the future, otherwise give it 30 min.
  const close = closesAt && new Date(closesAt) > now ? closesAt : new Date(now.getTime() + 30 * 60_000).toISOString();
  const { error } = await supabase
    .from("drops")
    .update({ opens_at: now.toISOString(), closes_at: close })
    .eq("id", id);
  if (error) return { error: error.message };
  refresh();
  return { success: "Open now." };
}

export async function closeDropNow(id: number, opensAt: string): Promise<ActionState> {
  const { supabase } = await getAdmin();
  const now = new Date();
  const opens = new Date(opensAt) < now ? opensAt : new Date(now.getTime() - 60_000).toISOString();
  const { error } = await supabase.from("drops").update({ opens_at: opens, closes_at: now.toISOString() }).eq("id", id);
  if (error) return { error: error.message };
  refresh();
  return { success: "Closed." };
}

export async function settleDrop(_: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase } = await getAdmin();
  const id = Number(formData.get("drop_id"));
  const raw = String(formData.get("answer") ?? "").replace(/[$,\s]/g, "");
  const answer = Number(raw);
  if (!raw || !Number.isFinite(answer)) return { error: "Enter the real answer as a number." };
  const { data, error } = await supabase.rpc("drop_settle", { p_drop_id: id, p_answer: answer });
  if (error) return { error: error.message };
  refresh();
  return { success: `Settled. Paid out ${data} people 💸` };
}

export async function unsettleDrop(id: number): Promise<ActionState> {
  const { supabase } = await getAdmin();
  const { error } = await supabase.rpc("drop_unsettle", { p_drop_id: id });
  if (error) return { error: error.message };
  refresh();
  return { success: "Payouts reversed. Settle again with the right answer." };
}

export async function giveSats(_: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase } = await getAdmin();
  const userId = String(formData.get("user_id") ?? "");
  const amount = Math.trunc(Number(formData.get("amount")));
  const reason = String(formData.get("reason") ?? "").trim();
  if (!userId) return { error: "Pick someone." };
  if (!amount) return { error: "Enter an amount (negative to take Sats away)." };
  const { error } = await supabase.rpc("admin_give_sats", { p_user_id: userId, p_amount: amount, p_reason: reason });
  if (error) return { error: error.message };
  refresh();
  return { success: `${amount > 0 ? "Sent" : "Took"} ${Math.abs(amount).toLocaleString()} sats ${amount > 0 ? "🪙" : "📉"}` };
}

export async function deleteSats(id: number): Promise<ActionState> {
  const { supabase } = await getAdmin();
  const { error } = await supabase.rpc("admin_delete_sats", { p_id: id });
  if (error) return { error: error.message };
  refresh();
  return {};
}

export async function removeBingoPhoto(userId: string, promptId: number): Promise<ActionState> {
  const { supabase } = await getAdmin();
  const { data: path, error } = await supabase.rpc("admin_remove_bingo_photo", {
    p_user_id: userId,
    p_prompt_id: promptId,
  });
  if (error) return { error: error.message };
  if (path) await supabase.storage.from("bingo").remove([path]);
  refresh();
  return { success: "Photo removed." };
}
