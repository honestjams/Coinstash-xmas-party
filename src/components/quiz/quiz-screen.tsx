"use client";

import { AnimatePresence, motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { OPTION_STYLES, useCountdown, useQuiz } from "./use-quiz";

export function QuizScreen() {
  const { data, leaderboard, error, offsetMs } = useQuiz({ intervalMs: 1000, withLeaderboard: true });
  const q = data?.question;
  const secondsLeft = useCountdown(q?.ends_at, offsetMs);

  if (error) return <p className="m-auto text-[3vh] text-accent">{error}</p>;
  if (!data) return null;

  return (
    <AnimatePresence mode="wait">
      {data.phase === "lobby" || !q ? (
        <motion.div key="lobby" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-1 flex-col items-center justify-center text-center">
          <p className="text-[14vh] leading-none">🧠</p>
          <h1 className="mt-[3vh] font-display text-[9vh] font-extrabold leading-none tracking-tight">
            The Coinstash <span className="text-primary">Quiz</span>
          </h1>
          <p className="mt-[4vh] text-[3.4vh] text-muted">Grab your phone and open</p>
          <p className="mt-[1vh] font-mono text-[5vh] font-bold text-gold">coinstash-xmas.vercel.app/quiz</p>
          <p className="mt-[4vh] text-[2.6vh] text-muted">
            {data.total_questions} questions · faster answers score more
          </p>
        </motion.div>
      ) : data.phase === "finished" ? (
        <motion.div key="finished" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-1 flex-col items-center justify-center">
          <h1 className="font-display text-[8vh] font-extrabold">🏆 Final standings</h1>
          <Podium rows={leaderboard} />
          <ol className="mt-[3vh] grid w-full max-w-[70vw] grid-cols-2 gap-x-[4vw] gap-y-[1vh] text-[2.6vh]">
            {leaderboard.slice(3, 13).map((r, i) => (
              <li key={r.user_id} className="flex justify-between border-b border-border py-[0.6vh]">
                <span>
                  <span className="mr-3 font-mono text-muted">{i + 4}</span>
                  {r.display_name}
                </span>
                <span className="font-mono font-bold text-gold">{r.points.toLocaleString()}</span>
              </li>
            ))}
          </ol>
        </motion.div>
      ) : (
        <motion.div key={`q-${q.id}-${data.phase}`} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex flex-1 flex-col">
          <div className="flex items-center justify-between font-mono text-[2.4vh] font-semibold uppercase tracking-[0.2em] text-muted">
            <span>
              Q{q.number}/{data.total_questions} · {q.round_title}
            </span>
            <span>{q.answers_in} answered</span>
          </div>

          <div className="mt-[3vh] flex items-start gap-[3vw]">
            <h1 className="flex-1 font-display text-[6.5vh] font-extrabold leading-[1.1] tracking-tight">{q.prompt}</h1>
            {data.phase === "question" ? (
              <div
                className={cn(
                  "grid size-[16vh] shrink-0 place-items-center rounded-full border-[1vh] font-mono text-[7vh] font-bold tabular-nums",
                  secondsLeft < 5 ? "border-accent text-accent" : "border-primary text-primary",
                )}
              >
                {Math.ceil(secondsLeft)}
              </div>
            ) : null}
          </div>

          <div className="mt-auto grid grid-cols-2 gap-[2vh] pt-[4vh]">
            {q.options.map((opt, i) => {
              const style = OPTION_STYLES[i]!;
              const revealed = data.phase === "reveal";
              const isCorrect = q.correct_index === i;
              const count = q.breakdown?.[i] ?? 0;
              const max = Math.max(1, ...(q.breakdown ?? [1]));
              return (
                <div
                  key={i}
                  className={cn(
                    "relative flex min-h-[14vh] items-center gap-[2vw] overflow-hidden rounded-[2vh] px-[2vw] text-[3.6vh] font-bold text-white transition-opacity duration-500",
                    style.bg,
                    revealed && !isCorrect && "opacity-30",
                  )}
                >
                  {revealed ? (
                    <motion.div
                      className="absolute inset-y-0 left-0 bg-white/20"
                      initial={{ width: 0 }}
                      animate={{ width: `${(count / max) * 100}%` }}
                      transition={{ duration: 0.8, ease: "easeOut" }}
                    />
                  ) : null}
                  <span className="relative text-[4.5vh]">{style.shape}</span>
                  <span className="relative flex-1 leading-tight">{opt}</span>
                  {revealed ? <span className="relative font-mono text-[3vh]">{count}</span> : null}
                  {revealed && isCorrect ? <span className="relative text-[5vh]">✓</span> : null}
                </div>
              );
            })}
          </div>

          {data.phase === "reveal" && leaderboard.length ? (
            <div className="mt-[3vh] flex flex-wrap items-center gap-x-[3vw] gap-y-[1vh] text-[2.6vh]">
              <span className="font-mono text-[2vh] font-bold uppercase tracking-[0.2em] text-muted">Top 5</span>
              {leaderboard.slice(0, 5).map((r, i) => (
                <span key={r.user_id}>
                  {["🥇", "🥈", "🥉", "4.", "5."][i]} {r.display_name}{" "}
                  <span className="font-mono font-bold text-gold">{r.points.toLocaleString()}</span>
                </span>
              ))}
            </div>
          ) : null}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function Podium({ rows }: { rows: { user_id: string; display_name: string; points: number }[] }) {
  const order = [1, 0, 2]; // 2nd, 1st, 3rd
  const heights = ["h-[22vh]", "h-[30vh]", "h-[16vh]"];
  return (
    <div className="mt-[4vh] flex items-end justify-center gap-[2vw]">
      {order.map((idx, col) => {
        const r = rows[idx];
        if (!r) return <div key={col} className="w-[18vw]" />;
        return (
          <motion.div
            key={r.user_id}
            initial={{ y: 60, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.4 + (2 - idx) * 0.6, type: "spring", stiffness: 160, damping: 14 }}
            className="flex w-[18vw] flex-col items-center"
          >
            <p className="text-[6vh]">{["🥇", "🥈", "🥉"][idx]}</p>
            <p className="truncate text-center font-display text-[3.6vh] font-extrabold">{r.display_name}</p>
            <p className="font-mono text-[2.6vh] font-bold text-gold">{r.points.toLocaleString()}</p>
            <div className={cn("mt-[1vh] w-full rounded-t-[2vh] bg-primary/25 border-t-4 border-primary", heights[col])} />
          </motion.div>
        );
      })}
    </div>
  );
}
