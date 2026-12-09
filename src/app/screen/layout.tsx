import { TickerTape } from "@/components/layout/ticker-tape";

/** Full-screen "TV mode" for the party screen. Log in as Josh, open, press F11. */
export default function ScreenLayout({ children }: LayoutProps<"/screen">) {
  return (
    <div className="dark grid-bg flex min-h-dvh flex-col bg-bg text-text">
      <TickerTape />
      <main className="flex flex-1 flex-col px-[4vw] py-[3vh]">{children}</main>
    </div>
  );
}
