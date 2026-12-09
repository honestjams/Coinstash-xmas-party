"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useState } from "react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { OPTION_STYLES, useCountdown, useQuiz } from "./use-quiz";

export function QuizPlayer({ myId }: { myId: string }) {
  const { data, leaderboard, error, offsetMs, refetch, supabase } = useQuiz();
  const [submitting, setSubmitting] = useState<{ qid: number; choice: number } | null>(null);
  const [submitError, setSubmitError] = useState<string>();
  const q = data?.question;
  const secondsLeft = useCountdown(q?.ends_at, offsetMs);

  if (error) {
    return <Card className="mt-6 text-center text-accent">Couldn&apos;t load the quiz: {error}</Card>;
  }
  if (!data) {
    return <div className="mt-6 h-72 animate-pulse rounded-3xl bg-surface-2" />;
  }

  const myRank = leaderboard.findIndex((r) => r.user_id === myId) + 1;
  const chosen = data.my_answer?.choice ?? (submitting && submitting.qid === q?.id ? submitting.choice : null);
  const timeUp = data.phase === "question" && secondsLeft <= 0;

  async function answer(i: number) {
    if (!q || chosen !== null || timeUp) return;
    setSubmitting({ qid: q.id, choice: i });
    setSubmitError(undefined);
    if (navigator.vibrate) navigator.vibrate(30);
    const { error: e } = await supabase.rpc("quiz_submit", { p_question_id: q.id, p_choice: i });
    if (e) {
      setSubmitError(e.message);
      setSubmitting(null);
    }
    void refetch();
  }

  return (
    <div className="mt-6 space-y-4">
      <div className="flex items-center justify-between font-mono text-xs font-semibold uppercase tracking-[0.14em] text-muted">
        <span>
          {q ? `Q${q.number}/${data.total_questions} · ${q.round_title}` : "Lobby"}
        </span>
        <span className="text-gold">{data.my_total.toLocaleString()} pts</span>
      </div>

      <AnimatePresence mode="wait">
        {data.phase === "lobby" || !q ? (
          <motion.div key="lobby" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <Card className="py-10 text-center">
              <motion.p
                className="text-6xl"
                animate={{ rotate: [0, 10, -10, 0] }}
                transition={{ repeat: Infinity, duration: 2.2 }}
              >
                🧠
              </motion.p>
              <h2 className="mt-3 font-display text-2xl font-extrabold">Waiting for the host…</h2>
              <p className="mt-1 text-muted">Keep this screen open. Questions appear here automatically.</p>
              <ul className="mx-auto mt-5 max-w-xs space-y-1 text-left text-sm text-muted">
                <li>⚡ Faster correct answers score more (up to 1,000)</li>
                <li>🔒 Your first tap is final</li>
                <li>📺 Watch the big screen for the question</li>
              </ul>
            </Card>
          </motion.div>
        ) : data.phase === "finished" ? (
          <motion.div key="finished" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
            <Card className="text-center">
              <p className="text-5xl">{myRank === 1 ? "👑" : myRank && myRank <= 3 ? "🥉" : "🎉"}</p>
              <h2 className="mt-2 font-display text-2xl font-extrabold">That&apos;s a wrap!</h2>
              <p className="mt-1 text-muted">
                {myRank ? `You finished #${myRank} with ${data.my_total.toLocaleString()} pts` : "Thanks for playing!"}
              </p>
            </Card>
            <Leaderboard rows={leaderboard} myId={myId} />
          </motion.div>
        ) : (
          <motion.div key={`q-${q.id}`} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }}>
            <Card>
              <h2 className="font-display text-2xl font-extrabold leading-snug">{q.prompt}</h2>
              {data.phase === "question" ? (
                <div className="mt-4 h-2 overflow-hidden rounded-full bg-surface-2">
                  <div
                    className={cn("h-full rounded-full transition-[width] duration-200 ease-linear", secondsLeft < 5 ? "bg-accent" : "bg-primary")}
                    style={{ width: `${Math.min(100, (secondsLeft / q.time_limit_s) * 100)}%` }}
                  />
                </div>
              ) : null}
            </Card>

            <div className="mt-3 flex min-h-12 flex-col items-center justify-center text-center" aria-live="polite">
              {data.phase === "question" ? (
                chosen !== null ? (
                  <p className="font-semibold text-primary">🔒 Locked in. Fingers crossed…</p>
                ) : timeUp ? (
                  <p className="font-semibold text-accent">⏱️ Time&apos;s up!</p>
                ) : (
                  <p className="font-mono text-2xl font-bold tabular-nums">{Math.ceil(secondsLeft)}s</p>
                )
              ) : data.my_answer ? (
                data.my_answer.is_correct ? (
                  <motion.p initial={{ scale: 0.6 }} animate={{ scale: 1 }} className="font-display text-2xl font-extrabold text-primary">
                    +{data.my_answer.points} 🚀 To the moon!
                  </motion.p>
                ) : (
                  <p className="font-display text-2xl font-extrabold text-accent">Rekt. 📉 0 pts</p>
                )
              ) : (
                <p className="font-semibold text-muted">No answer. Paper hands? 🧻</p>
              )}
              {submitError ? <p className="mt-1 text-sm font-semibold text-accent">{submitError}</p> : null}
            </div>

            <div className="mt-3 grid grid-cols-1 gap-2.5">
              {q.options.map((opt, i) => {
                const style = OPTION_STYLES[i]!;
                const isChosen = chosen === i;
                const isCorrect = q.correct_index === i;
                const revealed = data.phase === "reveal";
                const dim =
                  (revealed && !isCorrect) || (!revealed && chosen !== null && !isChosen) || (!revealed && timeUp && !isChosen);
                return (
                  <motion.button
                    key={i}
                    type="button"
                    whileTap={chosen === null && !timeUp ? { scale: 0.96 } : undefined}
                    disabled={chosen !== null || timeUp || revealed}
                    onClick={() => answer(i)}
                    className={cn(
                      "flex min-h-16 items-center gap-3 rounded-2xl px-4 text-left font-bold text-white shadow-sm transition-opacity",
                      style.bg,
                      dim && "opacity-35",
                      isChosen && "ring-4 ring-offset-2 ring-offset-bg",
                      isChosen && style.ring,
                    )}
                  >
                    <span className="text-xl">{style.shape}</span>
                    <span className="flex-1 text-[17px] leading-snug">{opt}</span>
                    {revealed && isCorrect ? <span className="text-2xl">✓</span> : null}
                    {revealed && q.breakdown ? (
                      <span className="font-mono text-sm opacity-90">{q.breakdown[i]}</span>
                    ) : null}
                  </motion.button>
                );
              })}
            </div>

            {data.phase === "reveal" ? <Leaderboard rows={leaderboard.slice(0, 5)} myId={myId} compact /> : null}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Leaderboard({ rows, myId, compact }: { rows: { user_id: string; display_name: string; points: number }[]; myId: string; compact?: boolean }) {
  if (!rows.length) return null;
  return (
    <Card className="mt-3">
      <h3 className="mb-2 font-display text-lg font-bold">{compact ? "Top 5" : "Leaderboard"}</h3>
      <ol className="space-y-1">
        {rows.map((r, i) => (
          <li
            key={r.user_id}
            className={cn("flex items-center gap-3 rounded-xl px-2 py-1.5", r.user_id === myId && "bg-primary/10")}
          >
            <span className="w-6 font-mono text-sm font-bold text-muted">{i < 3 ? ["🥇", "🥈", "🥉"][i] : i + 1}</span>
            <span className="flex-1 truncate font-semibold">{r.display_name}</span>
            <span className="font-mono font-bold tabular-nums text-gold">{r.points.toLocaleString()}</span>
          </li>
        ))}
      </ol>
    </Card>
  );
}
