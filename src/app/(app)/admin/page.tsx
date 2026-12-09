import { Suspense } from "react";
import { DeleteUserButton, PendingActions, UnblockButton } from "@/components/admin/people-actions";
import { ResetPasswordButton } from "@/components/admin/reset-password-button";
import { Avatar } from "@/components/ui/avatar";
import { AutoRefresh } from "@/components/ui/auto-refresh";
import { Card } from "@/components/ui/card";
import { PageEnter } from "@/components/ui/page-enter";
import { Skeleton } from "@/components/ui/skeleton";
import { getAdmin } from "@/lib/data";

function when(ts: string) {
  return new Date(ts).toLocaleString("en-AU", {
    timeZone: "Australia/Brisbane",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
}

export default function AdminPeoplePage() {
  return (
    <PageEnter>
      <Suspense fallback={<Skeleton className="mt-4 h-96" />}>
        <PeopleContent />
      </Suspense>
    </PageEnter>
  );
}

async function PeopleContent() {
  const { supabase, profile: me } = await getAdmin();
  const [{ data: people }, { data: blocked }] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, display_name, email, status, role, santa_opt_in, wishlist, created_at")
      .order("created_at", { ascending: true }),
    supabase.from("blocked_emails").select("email, blocked_at").order("blocked_at", { ascending: false }),
  ]);
  const pending = people?.filter((p) => p.status === "pending") ?? [];
  const approved = (people?.filter((p) => p.status === "approved") ?? []).sort((a, b) =>
    a.display_name.localeCompare(b.display_name),
  );

  return (
    <div className="mt-4 space-y-4">
      <AutoRefresh intervalMs={15000} />

      <Card className={pending.length ? "border-gold/50" : undefined}>
        <h2 className="font-display text-xl font-bold">
          🛂 Sign-up requests {pending.length ? <span className="text-gold">({pending.length})</span> : null}
        </h2>
        <p className="mt-1 text-sm text-muted">
          Only approve people you know. Pending accounts can&apos;t see anything in the app.
        </p>
        {pending.length === 0 ? (
          <p className="mt-4 rounded-2xl bg-surface-2 p-4 text-center text-sm text-muted">
            No one waiting. 🧘
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-border">
            {pending.map((p) => (
              <li key={p.id} className="py-3">
                <div className="flex items-center gap-3">
                  <Avatar name={p.display_name} className="size-9 text-xs" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{p.display_name}</p>
                    <p className="truncate text-xs text-muted">
                      {p.email} · {when(p.created_at)}
                    </p>
                  </div>
                </div>
                <PendingActions userId={p.id} name={p.display_name} />
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card>
        <h2 className="font-display text-xl font-bold">👥 Approved staff ({approved.length})</h2>
        <ul className="mt-3 divide-y divide-border">
          {approved.map((p) => (
            <li key={p.id} className="py-2.5">
              <div className="flex items-center gap-3">
                <Avatar name={p.display_name} className="size-9 text-xs" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">
                    {p.display_name} {p.role === "admin" ? <span title="Admin">🐋</span> : null}
                  </p>
                  <p className="truncate text-xs text-muted">{p.email}</p>
                </div>
                <span className="text-xs" title="Has a wishlist">{p.wishlist.trim() ? "📝" : ""}</span>
                <span
                  className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
                    p.santa_opt_in ? "bg-primary/15 text-primary" : "bg-surface-2 text-muted"
                  }`}
                  title="Secret Santa"
                >
                  {p.santa_opt_in ? "Santa" : "Out"}
                </span>
              </div>
              {p.id !== me.id ? (
                <div className="flex flex-wrap items-center justify-end">
                  <ResetPasswordButton userId={p.id} name={p.display_name} />
                  <DeleteUserButton userId={p.id} name={p.display_name} />
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      </Card>

      {blocked && blocked.length > 0 ? (
        <Card>
          <h2 className="font-display text-xl font-bold">🚫 Blocked emails ({blocked.length})</h2>
          <ul className="mt-3 divide-y divide-border">
            {blocked.map((b) => (
              <li key={b.email} className="flex items-center gap-3 py-1.5">
                <span className="min-w-0 flex-1 truncate text-sm">{b.email}</span>
                <UnblockButton email={b.email} />
              </li>
            ))}
          </ul>
        </Card>
      ) : null}
    </div>
  );
}
