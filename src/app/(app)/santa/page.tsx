import { Suspense } from "react";
import { GiftReadyToggle, OptInToggle } from "@/components/santa/toggles";
import { RevealCard } from "@/components/santa/reveal-card";
import { WishlistForm } from "@/components/santa/wishlist-form";
import { Card, Eyebrow } from "@/components/ui/card";
import { PageEnter } from "@/components/ui/page-enter";
import { Skeleton } from "@/components/ui/skeleton";
import { getMe, getSettings } from "@/lib/data";

export default function SantaPage() {
  return (
    <PageEnter>
      <section className="pt-4">
        <Eyebrow>Secret Santa</Eyebrow>
        <h1 className="mt-2 font-display text-4xl font-extrabold leading-[1.05] tracking-tight">
          Who are you <span className="text-accent">gifting</span>?
        </h1>
      </section>
      <Suspense
        fallback={
          <div className="mt-6 space-y-4">
            <Skeleton className="h-64" />
            <Skeleton className="h-48" />
          </div>
        }
      >
        <SantaContent />
      </Suspense>
    </PageEnter>
  );
}

async function SantaContent() {
  const [{ supabase, profile }, settings] = await Promise.all([getMe(), getSettings()]);

  const { data: pair } = await supabase
    .from("santa_pairs")
    .select("gift_ready, receiver:profiles!santa_pairs_receiver_id_fkey(display_name, wishlist)")
    .eq("giver_id", profile.id)
    .maybeSingle();

  const drawn = Boolean(settings?.santa_drawn_at);

  return (
    <div className="mt-6 space-y-4">
      {pair?.receiver ? (
        <>
          <RevealCard name={pair.receiver.display_name} wishlist={pair.receiver.wishlist} />
          <Card>
            <GiftReadyToggle initial={pair.gift_ready} />
          </Card>
        </>
      ) : drawn ? (
        <Card className="text-center">
          <div className="text-5xl">🫥</div>
          <h2 className="mt-2 font-display text-xl font-bold">You&apos;re not in this draw</h2>
          <p className="mt-1 text-muted">
            The names were drawn before you joined (or you opted out). Ping Josh and he can re-run it.
          </p>
        </Card>
      ) : (
        <Card className="text-center">
          <div className="text-5xl">🎲</div>
          <h2 className="mt-2 font-display text-xl font-bold">The draw hasn&apos;t happened yet</h2>
          <p className="mt-1 text-muted">
            Once everyone&apos;s signed up, Josh will run the draw. Your person will appear right here.
          </p>
        </Card>
      )}

      <Card className="grid grid-cols-2 gap-3">
        <div>
          <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-muted">Budget</p>
          <p className="mt-1 font-display text-2xl font-extrabold text-gold">{settings?.santa_budget}</p>
        </div>
        <div>
          <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-muted">Hand-over</p>
          <p className="mt-1 font-display text-2xl font-extrabold">Thu 11 Dec</p>
        </div>
        {settings?.santa_note ? (
          <p className="col-span-2 text-sm text-muted">{settings.santa_note}</p>
        ) : null}
      </Card>

      <Card>
        <h2 className="font-display text-xl font-bold">Your wishlist</h2>
        <p className="mb-4 mt-1 text-sm text-muted">
          Only your Santa sees who they&apos;ve got, but anyone can see your wishlist. Drop some hints.
        </p>
        <WishlistForm initial={profile.wishlist} />
      </Card>

      <Card>
        <OptInToggle initial={profile.santa_opt_in} locked={drawn} />
      </Card>
    </div>
  );
}
