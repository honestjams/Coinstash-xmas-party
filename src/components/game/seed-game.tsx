"use client";

import { motion } from "framer-motion";
import { useEffect, useRef, useState, useTransition } from "react";
import { seedStart, seedSubmit } from "@/app/(app)/game-actions";
import { Button } from "@/components/ui/button";
import { Confetti } from "@/components/ui/confetti";
import { cn } from "@/lib/utils";

type Phase =
  | { k: "ready" }
  | { k: "memorise"; words: string[]; endsAt: number }
  | { k: "recall" }
  | { k: "done"; correct: number; amount: number; words: string[]; answer: string[] };

const MEMORISE_MS = 30_000;

export function SeedGame({
  dropId,
  previous,
  resumeRecall = false,
}: {
  dropId: number;
  previous: { correct: number; words: string[]; answer: string[] } | null;
  /** Started earlier but the page was reloaded after the 30s were up. */
  resumeRecall?: boolean;
}) {
  const [phase, setPhase] = useState<Phase>(
    previous
      ? { k: "done", correct: previous.correct, amount: -1, words: previous.words, answer: previous.answer }
      : resumeRecall
        ? { k: "recall" }
        : { k: "ready" },
  );
  const [answers, setAnswers] = useState<string[]>(Array(12).fill(""));
  const [pending, start] = useTransition();
  const [error, setError] = useState<string>();
  const [now, setNow] = useState(() => Date.now());
  const firstInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (phase.k !== "memorise") return;
    const id = setInterval(() => {
      const t = Date.now();
      setNow(t);
      if (t >= phase.endsAt) setPhase({ k: "recall" });
    }, 200);
    return () => clearInterval(id);
  }, [phase]);

  useEffect(() => {
    if (phase.k === "recall") firstInput.current?.focus();
  }, [phase.k]);

  if (phase.k === "ready") {
    return (
      <div className="space-y-3 text-center">
        <p className="text-6xl">🔐</p>
        <p className="text-muted">
          You get <strong className="text-text">30 seconds</strong> to memorise 12 words, then type them back in order.
          One attempt only. No screenshots (we&apos;re trusting you, ser).
        </p>
        <Button
          className="w-full text-lg"
          loading={pending}
          onClick={() =>
            start(async () => {
              setError(undefined);
              const r = await seedStart(dropId);
              if ("error" in r) return setError(r.error);
              const offset = new Date(r.server_now).getTime() - Date.now();
              const endsAt = new Date(r.started_at).getTime() + MEMORISE_MS - offset;
              setPhase({ k: "memorise", words: r.words, endsAt });
            })
          }
        >
          I&apos;m ready. Show me the words
        </Button>
        {error ? <p className="text-sm font-semibold text-accent">{error}</p> : null}
      </div>
    );
  }

  if (phase.k === "memorise") {
    const left = Math.max(0, phase.endsAt - now);
    return (
      <div className="space-y-4">
        <div className="h-2 overflow-hidden rounded-full bg-surface-2">
          <div
            className={cn("h-full rounded-full transition-[width] duration-200 ease-linear", left < 8000 ? "bg-accent" : "bg-primary")}
            style={{ width: `${(left / MEMORISE_MS) * 100}%` }}
          />
        </div>
        <p className="text-center font-mono text-3xl font-bold tabular-nums">{Math.ceil(left / 1000)}s</p>
        <ol className="grid grid-cols-3 gap-2">
          {phase.words.map((w, i) => (
            <motion.li
              key={i}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04 }}
              className="rounded-xl border border-border bg-surface-2 px-2 py-2 text-center"
            >
              <span className="block font-mono text-[10px] text-muted">{i + 1}</span>
              <span className="font-mono font-bold">{w}</span>
            </motion.li>
          ))}
        </ol>
        <Button variant="secondary" className="w-full" onClick={() => setPhase({ k: "recall" })}>
          Got it. I&apos;m ready to type
        </Button>
      </div>
    );
  }

  if (phase.k === "recall") {
    return (
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          start(async () => {
            setError(undefined);
            const r = await seedSubmit(dropId, answers);
            if ("error" in r) return setError(r.error);
            setPhase({ k: "done", correct: r.correct, amount: r.amount, words: r.words, answer: answers });
          });
        }}
      >
        <p className="text-center font-semibold">Type the 12 words in order</p>
        <ol className="grid grid-cols-2 gap-2">
          {answers.map((a, i) => (
            <li key={i} className="flex items-center gap-2">
              <span className="w-5 text-right font-mono text-xs text-muted">{i + 1}</span>
              <input
                ref={i === 0 ? firstInput : undefined}
                value={a}
                onChange={(e) => setAnswers((prev) => prev.map((x, j) => (j === i ? e.target.value : x)))}
                autoCapitalize="none"
                autoCorrect="off"
                autoComplete="off"
                spellCheck={false}
                aria-label={`Word ${i + 1}`}
                className="h-11 w-full min-w-0 rounded-xl border border-border bg-surface-2 px-3 font-mono outline-none focus:ring-4 focus:ring-primary/15"
              />
            </li>
          ))}
        </ol>
        {error ? <p className="text-sm font-semibold text-accent">{error}</p> : null}
        <Button type="submit" loading={pending} className="w-full">
          Submit seed phrase
        </Button>
        <p className="text-center text-xs text-muted">You have 3 minutes from when the words appeared.</p>
      </form>
    );
  }

  return (
    <div className="space-y-4 text-center">
      {phase.amount > 0 && phase.correct >= 9 ? <Confetti /> : null}
      <p className="text-6xl">{phase.correct === 12 ? "🧠" : phase.correct >= 8 ? "🔓" : phase.correct >= 4 ? "😅" : "💸"}</p>
      <p className="font-display text-3xl font-extrabold">{phase.correct}/12 words</p>
      <p className="text-muted">
        {phase.correct === 12
          ? "Perfect recall. Your funds are SAFU."
          : phase.correct >= 8
            ? "Wallet recovered (mostly)."
            : "Those coins are gone forever. RIP."}
      </p>
      {phase.amount >= 0 ? <p className="font-mono text-2xl font-bold text-gold">+{phase.amount.toLocaleString()} sats</p> : null}
      <ol className="grid grid-cols-3 gap-2 text-left">
        {phase.words.map((w, i) => {
          const ok = (phase.answer[i] ?? "").trim().toLowerCase() === w;
          return (
            <li key={i} className={cn("rounded-xl px-2 py-1.5 text-center font-mono text-sm", ok ? "bg-primary/15 text-primary" : "bg-accent/10 text-accent")}>
              {ok ? "✓" : "✗"} {w}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
