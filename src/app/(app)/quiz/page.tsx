import { Suspense } from "react";
import { QuizPlayer } from "@/components/quiz/quiz-player";
import { Eyebrow } from "@/components/ui/card";
import { PageEnter } from "@/components/ui/page-enter";
import { Skeleton } from "@/components/ui/skeleton";
import { getMe } from "@/lib/data";

export default function QuizPage() {
  return (
    <PageEnter>
      <section className="pt-4">
        <Eyebrow>Live quiz</Eyebrow>
        <h1 className="mt-2 font-display text-3xl font-extrabold leading-[1.05] tracking-tight">
          The Coinstash <span className="text-primary">Quiz</span> 🧠
        </h1>
      </section>
      <Suspense fallback={<Skeleton className="mt-6 h-72" />}>
        <Player />
      </Suspense>
    </PageEnter>
  );
}

async function Player() {
  const { profile } = await getMe();
  return <QuizPlayer myId={profile.id} />;
}
