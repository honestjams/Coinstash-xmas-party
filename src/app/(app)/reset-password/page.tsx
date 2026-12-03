import { PasswordForm } from "@/components/me/forms";
import { Card, Eyebrow } from "@/components/ui/card";
import { PageEnter } from "@/components/ui/page-enter";

export default function ResetPasswordPage() {
  return (
    <PageEnter>
      <section className="pt-4">
        <Eyebrow>Account recovery</Eyebrow>
        <h1 className="mt-2 font-display text-4xl font-extrabold tracking-tight">
          Set a new password
        </h1>
        <p className="mt-2 text-muted">Pick something better than &quot;hunter2&quot; this time.</p>
      </section>
      <Card className="mt-6">
        <PasswordForm cta="Save new password" />
      </Card>
    </PageEnter>
  );
}
