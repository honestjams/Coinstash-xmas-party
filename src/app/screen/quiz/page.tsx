import { Suspense } from "react";
import { QuizScreen } from "@/components/quiz/quiz-screen";
import { getMe } from "@/lib/data";

export default function ScreenQuizPage() {
  return (
    <Suspense fallback={null}>
      <Gate />
    </Suspense>
  );
}

async function Gate() {
  await getMe(); // approved users only
  return <QuizScreen />;
}
