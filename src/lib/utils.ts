import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const STAFF_DOMAIN = "coinstash.com.au";

export function isStaffEmail(email: string) {
  return /^[a-z0-9._%+-]+@coinstash\.com\.au$/i.test(email.trim());
}

/** Only allow redirects to local paths (prevents open-redirects). */
export function safeNext(next: string | null | undefined, fallback = "/") {
  if (!next || !next.startsWith("/") || next.startsWith("//")) return fallback;
  return next;
}
