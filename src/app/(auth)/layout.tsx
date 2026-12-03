import { Logo } from "@/components/layout/logo";
import { TickerTape } from "@/components/layout/ticker-tape";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="grid-bg flex min-h-dvh flex-col">
      <TickerTape />
      <main className="pt-safe mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-5 py-10">
        <div className="mb-8">
          <Logo />
        </div>
        {children}
        <p className="mt-10 text-center font-mono text-[11px] uppercase tracking-[0.18em] text-muted">
          Thu 11 Dec · 10:00 AEST · Staff only
        </p>
      </main>
    </div>
  );
}
