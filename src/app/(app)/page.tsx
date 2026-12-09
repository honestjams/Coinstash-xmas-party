import { Suspense } from "react";
import { Countdown } from "@/components/home/countdown";
import { FeatureCard } from "@/components/home/feature-card";
import { Card, Eyebrow } from "@/components/ui/card";
import { PageEnter } from "@/components/ui/page-enter";
import { getMe } from "@/lib/data";

export default function HomePage() {
  return (
    <PageEnter>
      <section className="pt-4">
        <Eyebrow>Coinstash Xmas Party · 2026</Eyebrow>
        <h1 className="mt-2 font-display text-4xl font-extrabold leading-[1.05] tracking-tight">
          <Suspense fallback={<>GM 👋</>}>
            <Greeting />
          </Suspense>
          <br />
          <span className="text-primary">WAGMI</span> this Christmas.
        </h1>
      </section>

      <Card className="mt-6">
        <p className="mb-3 font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">
          Market opens · Thu 11 Dec · 10:00am
        </p>
        <Countdown />
      </Card>

      <section className="mt-6 grid grid-cols-2 gap-3">
        <div className="col-span-2">
          <FeatureCard
            href="/santa"
            icon="🎁"
            title="Secret Santa"
            body="See who you're buying for and drop some hints on your wishlist."
            status="live"
          />
        </div>
        <FeatureCard href="/awards" icon="🏆" title="Awards" body="Vote now: Whale of the Year, Paper Hands & more." status="live" />
        <FeatureCard href="/quiz" icon="🧠" title="The Quiz" body="Live on the day. Fastest right answer scores most." status="live" />
        <FeatureCard icon="📸" title="Photo Bingo" body="Laser eyes. Food candlesticks. Proof or it didn't happen." status="soon" />
        <FeatureCard icon="📈" title="Sats Leaderboard" body="Every challenge earns Sats. Top Stasher wins." status="soon" />
      </section>
    </PageEnter>
  );
}

async function Greeting() {
  const { profile } = await getMe();
  const first = profile.display_name.split(" ")[0];
  return <>GM, {first} 👋</>;
}
