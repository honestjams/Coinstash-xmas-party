import { Suspense } from "react";
import { QuizHost } from "@/components/admin/quiz-host";
import { AddQuestion, QuestionRow } from "@/components/admin/question-editor";
import { Card } from "@/components/ui/card";
import { PageEnter } from "@/components/ui/page-enter";
import { Skeleton } from "@/components/ui/skeleton";
import { getAdmin } from "@/lib/data";
import type { QuizQuestion } from "@/types/database";

export default function AdminQuizPage() {
  return (
    <PageEnter>
      <Suspense fallback={<Skeleton className="mt-4 h-96" />}>
        <QuizAdmin />
      </Suspense>
    </PageEnter>
  );
}

async function QuizAdmin() {
  const { supabase } = await getAdmin();
  const { data } = await supabase
    .from("quiz_questions")
    .select("*")
    .order("round")
    .order("position")
    .order("id");
  const questions = data ?? [];

  const rounds = new Map<number, { title: string; items: QuizQuestion[] }>();
  for (const q of questions) {
    const r = rounds.get(q.round) ?? { title: q.round_title, items: [] };
    r.items.push(q);
    rounds.set(q.round, r);
  }
  const last = questions.at(-1);
  let n = 0;

  return (
    <div className="mt-4 space-y-4">
      <QuizHost questions={questions} />

      <Card>
        <h2 className="font-display text-xl font-bold">📝 Questions ({questions.length})</h2>
        <p className="mt-1 text-sm text-muted">
          Only you can see these, answers included. Add your <strong className="text-text">Coinstash Lore</strong> and{" "}
          <strong className="text-text">Who Said It?</strong> rounds here. Rounds play in number order.
        </p>
        <div className="mt-4 space-y-5">
          {[...rounds.entries()].map(([round, r]) => (
            <section key={round}>
              <h3 className="mb-2 font-mono text-xs font-bold uppercase tracking-[0.16em] text-primary">
                Round {round} · {r.title}
              </h3>
              <ol className="space-y-2">
                {r.items.map((q) => (
                  <QuestionRow key={q.id} question={q} index={++n} />
                ))}
              </ol>
            </section>
          ))}
          <AddQuestion
            defaults={{
              round: last ? last.round + 1 : 1,
              round_title: "",
              position: 1,
            }}
          />
        </div>
      </Card>
    </div>
  );
}
