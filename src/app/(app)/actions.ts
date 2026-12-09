"use server";

import { randomInt } from "node:crypto";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { getMe } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";

export type ActionState = { error?: string; success?: string };

export async function saveWishlist(_: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase, profile } = await getMe();
  const wishlist = String(formData.get("wishlist") ?? "").slice(0, 2000);
  const { error } = await supabase.from("profiles").update({ wishlist }).eq("id", profile.id);
  if (error) return { error: "Couldn't save your wishlist. Try again." };
  refresh();
  return { success: "Wishlist saved. Your Santa thanks you 🎅" };
}

export async function setSantaOptIn(optIn: boolean) {
  const { supabase, profile } = await getMe();
  await supabase.from("profiles").update({ santa_opt_in: optIn }).eq("id", profile.id);
  refresh();
}

export async function setGiftReady(ready: boolean) {
  const { supabase, profile } = await getMe();
  await supabase.from("santa_pairs").update({ gift_ready: ready }).eq("giver_id", profile.id);
  refresh();
}

export async function saveProfile(_: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase, profile } = await getMe();
  const displayName = String(formData.get("display_name") ?? "").trim().slice(0, 60);
  if (!displayName) return { error: "Name can't be empty." };
  const { error } = await supabase
    .from("profiles")
    .update({ display_name: displayName })
    .eq("id", profile.id);
  if (error) return { error: "Couldn't save. Try again." };
  refresh();
  return { success: "Saved." };
}

export async function updatePassword(_: ActionState, formData: FormData): Promise<ActionState> {
  const password = String(formData.get("password") ?? "");
  if (password.length < 8) return { error: "Password needs at least 8 characters." };
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { error: "Couldn't update your password. Try a different one." };
  return { success: "Password updated. Diamond-hands security achieved 💎" };
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

// ---------- Admin --------------------------------------------------------

export async function runDraw(_: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase, profile } = await getMe();
  if (profile.role !== "admin") return { error: "Admins only." };
  const force = formData.get("force") === "true";
  const { data, error } = await supabase.rpc("run_santa_draw", { p_force: force });
  if (error) return { error: error.message };
  refresh();
  return { success: `Draw complete — ${data} Santas assigned. 🎁` };
}

export async function saveSettings(_: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase, profile } = await getMe();
  if (profile.role !== "admin") return { error: "Admins only." };
  const santa_budget = String(formData.get("santa_budget") ?? "").trim().slice(0, 40);
  const santa_note = String(formData.get("santa_note") ?? "").trim().slice(0, 500);
  const { error } = await supabase
    .from("app_settings")
    .update({ santa_budget, santa_note })
    .eq("id", true);
  if (error) return { error: "Couldn't save settings." };
  refresh();
  return { success: "Settings saved." };
}

const WORDS = ["HODL", "WAGMI", "MOON", "SATS", "WHALE", "PUMP", "STASH", "SANTA", "ELF", "BAUBLE"];

/** Admin: give a locked-out staff member a temporary password to share in person/Slack. */
export async function adminResetPassword(userId: string): Promise<ActionState & { password?: string }> {
  const { supabase, profile } = await getMe();
  if (profile.role !== "admin") return { error: "Admins only." };
  const password = `${WORDS[randomInt(WORDS.length)]}-${randomInt(1000, 9999)}-${WORDS[randomInt(WORDS.length)]}-${randomInt(1000, 9999)}`;
  const { error } = await supabase.rpc("admin_set_password", { p_user_id: userId, p_password: password });
  if (error) return { error: error.message };
  return { success: "Temporary password set.", password };
}

// ---------- Awards (players) -------------------------------------------------

export async function castVote(awardId: number, nomineeId: string): Promise<ActionState> {
  const { supabase } = await getMe();
  const { error } = await supabase.rpc("cast_award_vote", {
    p_award_id: awardId,
    p_nominee_id: nomineeId,
  });
  if (error) return { error: error.message };
  refresh();
  return { success: "Vote locked in 🗳️" };
}
