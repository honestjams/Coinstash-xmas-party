import { Suspense } from "react";
import { BottomNav } from "@/components/layout/bottom-nav";
import { Logo } from "@/components/layout/logo";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { TickerTape } from "@/components/layout/ticker-tape";
import { getMe } from "@/lib/data";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="grid-bg flex min-h-dvh flex-col">
      <header className="pt-safe sticky top-0 z-30 bg-bg/80 backdrop-blur-xl">
        <TickerTape />
        <div className="mx-auto flex max-w-xl items-center justify-between px-5 py-3">
          <Logo />
          <ThemeToggle />
        </div>
      </header>
      <main className="mx-auto w-full max-w-xl flex-1 px-5 pb-28 pt-2">{children}</main>
      <Suspense fallback={<div className="pb-safe fixed inset-x-0 bottom-0 z-40 h-16 border-t border-border bg-surface/90" />}>
        <Nav />
      </Suspense>
    </div>
  );
}

async function Nav() {
  const { profile } = await getMe();
  return <BottomNav isAdmin={profile.role === "admin"} />;
}
