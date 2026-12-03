import Link from "next/link";

export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2 font-display text-lg font-extrabold tracking-tight">
      <span className="grid size-8 place-items-center rounded-xl bg-primary text-primary-fg">
        🎄
      </span>
      <span>
        Coinstash <span className="text-accent">Xmas</span>
      </span>
    </Link>
  );
}
