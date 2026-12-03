"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isStaffEmail, safeNext } from "@/lib/utils";

export type AuthState = { error?: string; success?: string; email?: string };

async function origin() {
  const h = await headers();
  return (
    h.get("origin") ??
    `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host")}`
  );
}

export async function login(_: AuthState, formData: FormData): Promise<AuthState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const next = safeNext(String(formData.get("next") ?? ""));

  if (!isStaffEmail(email)) {
    return { error: "Use your @coinstash.com.au email.", email };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    if (error.code === "email_not_confirmed") {
      return {
        error: "Confirm your email first — check your inbox (and spam) for the link.",
        email,
      };
    }
    return { error: "Wrong email or password. Paper hands on the keyboard?", email };
  }

  redirect(next);
}

export async function signup(_: AuthState, formData: FormData): Promise<AuthState> {
  const displayName = String(formData.get("display_name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");

  if (!displayName) return { error: "What should we call you?", email };
  if (!isStaffEmail(email)) {
    return { error: "Staff only — use your @coinstash.com.au email.", email };
  }
  if (password.length < 8) {
    return { error: "Password needs at least 8 characters.", email };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: `${await origin()}/auth/confirm?next=/santa`,
      data: { display_name: displayName.slice(0, 60) },
    },
  });

  if (error) {
    if (error.code === "user_already_exists") {
      return { error: "You're already signed up — log in instead.", email };
    }
    if (error.code === "weak_password") {
      return { error: "That password is too weak. Try something longer.", email };
    }
    return { error: "Couldn't sign you up. Try again in a minute.", email };
  }

  // Email confirmation off → we already have a session.
  if (data.session) redirect("/santa");

  return {
    success: `Nearly there! We sent a confirmation link to ${email}. Open it on this device to finish.`,
    email,
  };
}

export async function requestPasswordReset(
  _: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!isStaffEmail(email)) {
    return { error: "Use your @coinstash.com.au email.", email };
  }

  const supabase = await createClient();
  await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${await origin()}/auth/confirm?next=/reset-password`,
  });

  // Same message either way, so this can't be used to discover accounts.
  return {
    success: "If that account exists, a reset link is on its way.",
    email,
  };
}
