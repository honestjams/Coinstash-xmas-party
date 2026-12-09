import type { WallPhoto } from "@/types/database";

export function PhotoGrid({ photos, action }: { photos: (WallPhoto & { url: string })[]; action?: (p: WallPhoto) => React.ReactNode }) {
  if (!photos.length) {
    return (
      <div className="mt-6 rounded-3xl border border-dashed border-border p-8 text-center text-muted">
        <p className="text-4xl">📷</p>
        <p className="mt-2">No photos yet. Go fill your bingo card!</p>
      </div>
    );
  }
  return (
    <ul className="mt-4 columns-2 gap-2 sm:columns-3">
      {photos.map((p) => (
        <li key={`${p.user_id}-${p.prompt_id}`} className="mb-2 break-inside-avoid overflow-hidden rounded-2xl border border-border bg-surface">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={p.url} alt={`${p.display_name}: ${p.prompt}`} loading="lazy" className="w-full" />
          <div className="p-2">
            <p className="text-xs font-semibold leading-snug">
              {p.emoji} {p.prompt}
            </p>
            <p className="text-xs text-muted">{p.display_name}</p>
            {action ? action(p) : null}
          </div>
        </li>
      ))}
    </ul>
  );
}
