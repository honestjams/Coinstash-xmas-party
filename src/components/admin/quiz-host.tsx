"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { quizHost } from "@/app/(app)/admin/actions";
import { useCountdown, useQuiz } from "@/components/quiz/use-quiz";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FormMessage } from "@/components/ui/field";
import type { QuizQuestion } from "@/types/database";

const PHASE_LABEL = {
  lobby: "🟡 Lobby",
  question: "🟢 Question live",
  reveal: "🔵 Answer revealed",
  finished: "🏁 Finished",
} as const;

export function QuizHost({ questions }: { questions: QuizQuestion[] }) {
  const { data, offsetMs, refetch } = useQuiz({ intervalMs: 1000 });
  const [pending, start] = useTransition();
  const [error, setError] = useState<string>();
  const [confirmReset, setConfirmReset] = useState(false);
  const q = data?.question;
  const secondsLeft = useCountdown(q?.ends_at, offsetMs);
  const full = q ? questions.find((x) => x.id === q.id) : undefined;
  const isLast = q ? q.number >= (data?.total_questions ?? 0) : false;

  function run(action: "start" | "reveal" | "finish" | "reset") {
    setError(undefined);
    start(async () => {
      const r = await quizHost(action);
      if (r.error) setError(r.error);
      setConfirmReset(false);
      await refetch();
    });
  }

  if (!data) return <div className="h-48 animate-pulse rounded-3xl bg-surface-2" />;

  return (
    <Card className="space-y-4">
      <div className="flex items-center justify-between">
        <span className="rounded-full bg-surface-2 px-3 py-1 text-sm font-semibold">{PHASE_LABEL[data.phase]}</span>
        <Link href="/screen/quiz" target="_blank" className="text-sm font-semibold text-primary">
          Open big screen ↗
        </Link>
      </div>

      {q && data.phase !== "lobby" ? (
        <div className="rounded-2xl bg-surface-2 p-4">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">
            Q{q.number}/{data.total_questions} · {q.round_title}
          </p>
          <p className="mt-1 font-semibold">{q.prompt}</p>
          {full ? (
            <p className="mt-2 text-sm">
              Answer: <strong className="text-primary">{full.options[full.correct_index]}</strong>
            </p>
          ) : null}
          <div className="mt-3 flex gap-4 font-mono text-sm">
            <span>
              <strong className="text-lg tabular-nums">{q.answers_in}</strong> answered
            </span>
            {data.phase === "question" ? (
              <span className={secondsLeft < 5 ? "text-accent" : ""}>
                <strong className="text-lg tabular-nums">{Math.ceil(secondsLeft)}</strong>s left
              </span>
            ) : null}
          </div>
        </div>
      ) : (
        <p className="text-sm text-muted">
          {data.total_questions} questions ready. Put the big screen up, get everyone on{" "}
          <strong className="text-text">/quiz</strong>, then start.
        </p>
      )}

      <div className="grid gap-2">
        {data.phase === "lobby" ? (
          <Button loading={pending} onClick={() => run("start")} disabled={!data.total_questions}>
            ▶ Start question 1
          </Button>
        ) : data.phase === "question" ? (
          <Button loading={pending} onClick={() => run("reveal")} variant={secondsLeft > 0 ? "secondary" : "primary"}>
            {secondsLeft > 0 ? "⏩ Reveal answer now" : "👀 Reveal answer"}
          </Button>
        ) : data.phase === "reveal" ? (
          isLast ? (
            <Button loading={pending} onClick={() => run("finish")}>
              🏁 Finish and show final standings
            </Button>
          ) : (
            <div className="grid grid-cols-[1fr_auto] gap-2">
              <Button loading={pending} onClick={() => run("start")}>
                ▶ Next question
              </Button>
              <Button variant="secondary" disabled={pending} onClick={() => run("finish")}>
                🏁 End
              </Button>
            </div>
          )
        ) : null}

        {confirmReset ? (
          <div className="grid grid-cols-2 gap-2">
            <Button variant="ghost" onClick={() => setConfirmReset(false)}>
              Cancel
            </Button>
            <Button variant="danger" loading={pending} onClick={() => run("reset")}>
              Wipe all scores
            </Button>
          </div>
        ) : (
          <Button variant="ghost" className="text-sm text-muted" onClick={() => setConfirmReset(true)}>
            ↺ Reset quiz (clears every answer and score)
          </Button>
        )}
      </div>
      <FormMessage>{error}</FormMessage>
    </Card>
  );
}
