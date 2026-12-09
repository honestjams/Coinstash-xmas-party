"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { submitBingo } from "@/app/(app)/game-actions";
import { Button } from "@/components/ui/button";
import { Confetti } from "@/components/ui/confetti";
import { compressImage } from "@/lib/image";
import { createClient } from "@/lib/supabase/client";
import { fmtTime } from "@/lib/time";
import { cn } from "@/lib/utils";
import type { BingoCard, BingoSubmitResult } from "@/types/database";

const LINES = [
  [0, 1, 2, 3, 4], [5, 6, 7, 8, 9], [10, 11, 12, 13, 14], [15, 16, 17, 18, 19], [20, 21, 22, 23, 24],
  [0, 5, 10, 15, 20], [1, 6, 11, 16, 21], [2, 7, 12, 17, 22], [3, 8, 13, 18, 23], [4, 9, 14, 19, 24],
  [0, 6, 12, 18, 24], [4, 8, 12, 16, 20],
];

type Cell = BingoCard["cells"][number];
type Toast = { id: number; text: string; big?: boolean };

export function BingoBoard({ userId }: { userId: string }) {
  const [supabase] = useState(createClient);
  const [card, setCard] = useState<BingoCard | null>(null);
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [error, setError] = useState<string>();
  const [active, setActive] = useState<Cell | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [party, setParty] = useState(0);
  const [loadedAt, setLoadedAt] = useState(0);

  const load = useCallback(async () => {
    const { data, error: e } = await supabase.rpc("bingo_my_card");
    if (e) return setError(e.message);
    const c = data as unknown as BingoCard;
    setLoadedAt(Date.now());
    setCard(c);
    const paths = c.cells.map((x) => x.photo_path).filter((p): p is string => Boolean(p));
    const missing = paths.filter((p) => !urls[p]);
    if (missing.length) {
      const { data: signed } = await supabase.storage.from("bingo").createSignedUrls(missing, 60 * 60 * 6);
      if (signed) {
        setUrls((prev) => {
          const next = { ...prev };
          for (const s of signed) if (s.path && s.signedUrl) next[s.path] = s.signedUrl;
          return next;
        });
      }
    }
  }, [supabase, urls]);

  useEffect(() => {
    // Only on mount; later loads happen after uploads. load() only sets state after an await.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const doneLines = useMemo(() => {
    if (!card) return new Set<number>();
    const done = new Set(card.cells.filter((c) => c.done).map((c) => c.pos));
    const cells = new Set<number>();
    for (const line of LINES) if (line.every((p) => done.has(p))) line.forEach((p) => cells.add(p));
    return cells;
  }, [card]);

  const toast = (text: string, big = false) => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, text, big }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), big ? 4500 : 2500);
  };

  const onUploaded = (r: BingoSubmitResult) => {
    if (r.first_blackout) toast("👑 FIRST FULL CARD IN THE OFFICE! +2,500", true);
    else if (r.blackout) toast("🌕 FULL CARD BLACKOUT!", true);
    if (r.first_line) toast("🚀 FIRST LINE IN THE OFFICE! +1,000", true);
    else if (r.new_lines > 0) toast(`🎉 BINGO! ${r.new_lines > 1 ? `${r.new_lines} lines` : "Line"} complete`, true);
    if (r.awarded > 0) toast(`+${r.awarded.toLocaleString()} sats`);
    else toast("📸 Photo updated");
    if (r.new_lines > 0 || r.blackout) setParty((p) => p + 1);
    void load();
  };

  if (error) return <p className="mt-6 text-center text-accent">{error}</p>;
  if (!card) {
    return (
      <div className="mt-6 grid grid-cols-5 gap-1.5">
        {Array.from({ length: 25 }, (_, i) => (
          <div key={i} className="aspect-square animate-pulse rounded-xl bg-surface-2" />
        ))}
      </div>
    );
  }

  const filled = card.cells.filter((c) => c.prompt_id !== null && c.done).length;

  return (
    <div className="mt-4">
      {party ? <Confetti key={party} /> : null}

      <div className="mb-3 flex items-center justify-between font-mono text-sm">
        <span>
          <strong className="text-lg">{filled}</strong>
          <span className="text-muted">/24 squares</span>
        </span>
        <span className="text-gold">{card.sats.toLocaleString()} bingo sats</span>
      </div>

      {!card.open ? (
        <p className="mb-3 rounded-2xl bg-surface-2 p-3 text-center text-sm font-semibold">
          {card.opens_at && loadedAt < new Date(card.opens_at).getTime()
            ? `🔒 Bingo opens at ${fmtTime(card.opens_at)}. Scope out your card now.`
            : "🔒 Bingo is closed. Pencils down!"}
        </p>
      ) : null}

      <div className="grid grid-cols-5 gap-1.5">
        {card.cells.map((c) => {
          const url = c.photo_path ? urls[c.photo_path] : undefined;
          const isFree = c.prompt_id === null;
          return (
            <motion.button
              key={c.pos}
              type="button"
              whileTap={{ scale: 0.94 }}
              disabled={isFree}
              onClick={() => setActive(c)}
              aria-label={`${c.prompt}${c.done ? " (done)" : ""}`}
              className={cn(
                "relative aspect-square overflow-hidden rounded-xl border p-1 text-center",
                isFree
                  ? "border-gold/50 bg-gold/15"
                  : c.done
                    ? "border-primary/60 bg-primary/10"
                    : "border-border bg-surface",
                doneLines.has(c.pos) && "ring-2 ring-gold",
              )}
            >
              {url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={url} alt="" className="absolute inset-0 size-full object-cover" />
              ) : null}
              <span
                className={cn(
                  "relative flex h-full flex-col items-center justify-center gap-0.5",
                  url && "justify-end bg-gradient-to-t from-black/70 to-transparent text-white",
                )}
              >
                <span className={cn("leading-none", url ? "text-sm" : "text-xl")}>{c.emoji}</span>
                {!url ? (
                  <span className="line-clamp-3 text-[8.5px] font-semibold leading-[1.15] sm:text-[10px]">
                    {isFree ? "FREE" : c.prompt}
                  </span>
                ) : null}
              </span>
            </motion.button>
          );
        })}
      </div>
      <p className="mt-2 text-center text-xs text-muted">
        50 sats a square · 200 a line · first line in the office +1,000 · full card +1,000 (first one +2,500)
      </p>

      <AnimatePresence>
        {active ? (
          <SquareSheet
            key={active.pos}
            cell={active}
            open={card.open}
            url={active.photo_path ? urls[active.photo_path] : undefined}
            userId={userId}
            onClose={() => setActive(null)}
            onUploaded={(r) => {
              setActive(null);
              onUploaded(r);
            }}
          />
        ) : null}
      </AnimatePresence>

      <div className="pointer-events-none fixed inset-x-0 top-24 z-50 flex flex-col items-center gap-2 px-4">
        <AnimatePresence>
          {toasts.map((t) => (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, y: -12, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12 }}
              className={cn(
                "rounded-2xl px-4 py-2 font-display font-extrabold shadow-xl",
                t.big ? "bg-gold text-lg text-[#1a1200]" : "bg-primary text-primary-fg",
              )}
            >
              {t.text}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}

function SquareSheet({
  cell,
  open,
  url,
  userId,
  onClose,
  onUploaded,
}: {
  cell: Cell;
  open: boolean;
  url?: string;
  userId: string;
  onClose: () => void;
  onUploaded: (r: BingoSubmitResult) => void;
}) {
  const [supabase] = useState(createClient);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string>();
  const [preview, setPreview] = useState<string | null>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const libraryRef = useRef<HTMLInputElement>(null);

  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview);
  }, [preview]);

  async function handle(file: File | undefined) {
    if (!file || cell.prompt_id === null) return;
    setError(undefined);
    setPreview(URL.createObjectURL(file));
    try {
      setBusy("Shrinking photo…");
      const { blob, ext, type } = await compressImage(file);
      if (blob.size > 10 * 1024 * 1024) throw new Error("That photo is too big (max 10 MB).");
      setBusy("Uploading…");
      const path = `${userId}/${cell.prompt_id}-${Date.now()}.${ext}`;
      const { error: upErr } = await supabase.storage.from("bingo").upload(path, blob, { contentType: type, upsert: false });
      if (upErr) throw new Error(upErr.message);
      setBusy("Scoring…");
      const r = await submitBingo(cell.prompt_id, path);
      if (r.error || !r.result) throw new Error(r.error ?? "Couldn't save that square");
      onUploaded(r.result);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed. Try again.");
      setBusy(null);
    }
  }

  return (
    <motion.div className="fixed inset-0 z-40 flex items-end justify-center bg-black/50 sm:items-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={busy ? undefined : onClose}>
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label={cell.prompt}
        initial={{ y: 60 }}
        animate={{ y: 0 }}
        exit={{ y: 60 }}
        transition={{ type: "spring", stiffness: 400, damping: 34 }}
        onClick={(e) => e.stopPropagation()}
        className="pb-safe w-full max-w-xl rounded-t-3xl border border-border bg-surface p-5 sm:rounded-3xl"
      >
        <div className="flex items-start gap-3">
          <span className="text-4xl">{cell.emoji}</span>
          <h2 className="flex-1 font-display text-2xl font-extrabold leading-tight">{cell.prompt}</h2>
          <button type="button" onClick={onClose} disabled={Boolean(busy)} className="grid size-11 place-items-center rounded-full text-xl text-muted" aria-label="Close">
            ✕
          </button>
        </div>

        {preview || url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview ?? url} alt="" className="mt-4 max-h-[45vh] w-full rounded-2xl object-cover" />
        ) : null}

        {open ? (
          <div className="mt-4 grid grid-cols-2 gap-2">
            <input ref={cameraRef} type="file" accept="image/*" capture="environment" hidden onChange={(e) => handle(e.target.files?.[0])} />
            <input ref={libraryRef} type="file" accept="image/*" hidden onChange={(e) => handle(e.target.files?.[0])} />
            <Button loading={Boolean(busy)} onClick={() => cameraRef.current?.click()}>
              📸 {url ? "Retake" : "Take photo"}
            </Button>
            <Button variant="secondary" disabled={Boolean(busy)} onClick={() => libraryRef.current?.click()}>
              🖼️ Library
            </Button>
          </div>
        ) : (
          <p className="mt-4 text-center text-sm text-muted">Bingo isn&apos;t open right now.</p>
        )}
        {busy ? <p className="mt-2 text-center text-sm font-semibold text-muted">{busy}</p> : null}
        {error ? <p className="mt-2 text-center text-sm font-semibold text-accent">{error}</p> : null}
        <p className="mt-3 text-center text-xs text-muted">Photos go on the shared photo wall. Keep it HR-survivable 😇</p>
      </motion.div>
    </motion.div>
  );
}
