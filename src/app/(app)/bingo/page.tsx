import Link from "next/link";
import { Suspense } from "react";
import { BingoBoard } from "@/components/bingo/bingo-board";
import { Eyebrow } from "@/components/ui/card";
import { PageEnter } from "@/components/ui/page-enter";
import { Skeleton } from "@/components/ui/skeleton";
import { getMe } from "@/lib/data";

export default function BingoPage() {
  return (
    <PageEnter>
      <section className="flex items-end justify-between gap-3 pt-4">
        <div>
          <Eyebrow>Proof or it didn&apos;t happen</Eyebrow>
          <h1 className="mt-2 font-display text-4xl font-extrabold leading-[1.05] tracking-tight">
            Photo <span className="text-primary">Bingo</span> 📸
          </h1>
        </div>
        <Link href="/wall" className="mb-1 shrink-0 rounded-full border border-border px-3 py-2 text-sm font-semibold">
          🖼️ Wall
        </Link>
      </section>
      <p className="mt-2 text-muted">Tap a square, snap the photo. Everyone&apos;s card is shuffled differently.</p>
      <Suspense fallback={<Skeleton className="mt-6 aspect-square" />}>
        <Board />
      </Suspense>
    </PageEnter>
  );
}

async function Board() {
  const { profile } = await getMe();
  return <BingoBoard userId={profile.id} />;
}
