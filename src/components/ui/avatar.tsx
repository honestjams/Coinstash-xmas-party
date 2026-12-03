import { cn } from "@/lib/utils";

const COLORS = ["#2ee6a6", "#ff4d5e", "#ffc857", "#7c9cff", "#ff8fd1", "#5ad1ff"];

function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

export function Avatar({
  name,
  className,
}: {
  name: string;
  className?: string;
}) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join("");
  const color = COLORS[hash(name) % COLORS.length];
  return (
    <span
      aria-hidden
      className={cn(
        "inline-grid size-10 shrink-0 place-items-center rounded-full font-display text-sm font-bold text-[#070b14]",
        className,
      )}
      style={{ background: color }}
    >
      {initials || "?"}
    </span>
  );
}
