import "server-only";
import { cache } from "react";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/** Current user's profile (any status), deduped per request. Redirects to /login if signed out. */
export const getMeAnyStatus = cache(async () => {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub;
  if (!userId) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .single();
  if (!profile) {
    // Account was deleted by an admin: clear the session.
    await supabase.auth.signOut();
    redirect("/login?error=removed");
  }

  return { supabase, profile };
});

/** Current APPROVED user. Pending users are sent to the waiting room. */
export const getMe = cache(async () => {
  const me = await getMeAnyStatus();
  if (me.profile.status !== "approved") redirect("/pending");
  return me;
});

/** Current approved admin, or 404. */
export const getAdmin = cache(async () => {
  const me = await getMe();
  if (me.profile.role !== "admin") notFound();
  return me;
});

export const getSettings = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.from("app_settings").select("*").single();
  return data;
});
