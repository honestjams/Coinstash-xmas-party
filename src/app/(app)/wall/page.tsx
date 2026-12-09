import { Suspense } from "react";
import { PhotoGrid } from "@/components/bingo/photo-grid";
import { AutoRefresh } from "@/components/ui/auto-refresh";
import { Eyebrow } from "@/components/ui/card";
import { PageEnter } from "@/components/ui/page-enter";
import { Skeleton } from "@/components/ui/skeleton";
import { getMe } from "@/lib/data";
import { getWall } from "@/lib/photos";

export default function WallPage() {
  return (
    <PageEnter>
      <section className="pt-4">
        <Eyebrow>Live from the party</Eyebrow>
        <h1 className="mt-2 font-display text-4xl font-extrabold leading-[1.05] tracking-tight">
          The <span className="text-primary">wall</span> 🖼️
        </h1>
      </section>
      <Suspense fallback={<Skeleton className="mt-6 h-96" />}>
        <Wall />
      </Suspense>
    </PageEnter>
  );
}

async function Wall() {
  const { supabase } = await getMe();
  const photos = await getWall(supabase, 120);
  return (
    <>
      <AutoRefresh intervalMs={20000} />
      <PhotoGrid photos={photos} />
    </>
  );
}
