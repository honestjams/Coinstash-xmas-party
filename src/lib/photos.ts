import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, WallPhoto } from "@/types/database";

/** Fetch recent bingo photos with short-lived signed URLs (bucket is private). */
export async function getWall(supabase: SupabaseClient<Database>, limit = 60) {
  const { data } = await supabase.rpc("bingo_wall", { p_limit: limit });
  const rows = data ?? [];
  if (!rows.length) return [] as (WallPhoto & { url: string })[];
  const { data: signed } = await supabase.storage.from("bingo").createSignedUrls(
    rows.map((r) => r.photo_path),
    60 * 60 * 2,
  );
  const byPath = new Map((signed ?? []).map((s) => [s.path, s.signedUrl]));
  return rows
    .map((r) => ({ ...r, url: byPath.get(r.photo_path) ?? "" }))
    .filter((r) => r.url);
}
