import { Suspense } from "react";
import { PasswordForm, ProfileForm } from "@/components/me/forms";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, Eyebrow } from "@/components/ui/card";
import { PageEnter } from "@/components/ui/page-enter";
import { Skeleton } from "@/components/ui/skeleton";
import { getMe } from "@/lib/data";
import { signOut } from "../actions";

export default function MePage() {
  return (
    <PageEnter>
      <section className="pt-4">
        <Eyebrow>Your wallet</Eyebrow>
        <h1 className="mt-2 font-display text-4xl font-extrabold tracking-tight">Profile</h1>
      </section>
      <Suspense fallback={<Skeleton className="mt-6 h-96" />}>
        <MeContent />
      </Suspense>
    </PageEnter>
  );
}

async function MeContent() {
  const { profile } = await getMe();
  return (
    <div className="mt-6 space-y-4">
      <Card className="flex items-center gap-4">
        <Avatar name={profile.display_name} className="size-14 text-lg" />
        <div className="min-w-0">
          <p className="truncate font-display text-xl font-bold">{profile.display_name}</p>
          <p className="truncate text-sm text-muted">{profile.email}</p>
          {profile.role === "admin" ? (
            <span className="mt-1 inline-block rounded-full bg-gold/15 px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-gold">
              🐋 Admin
            </span>
          ) : null}
        </div>
      </Card>
      <Card>
        <ProfileForm name={profile.display_name} />
      </Card>
      <Card>
        <h2 className="mb-3 font-display text-lg font-bold">Change password</h2>
        <PasswordForm />
      </Card>
      <form action={signOut}>
        <Button type="submit" variant="ghost" className="w-full text-accent">
          Log out
        </Button>
      </form>
    </div>
  );
}
