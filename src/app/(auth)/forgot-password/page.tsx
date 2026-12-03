import Link from "next/link";
import { Card } from "@/components/ui/card";

export default function ForgotPasswordPage() {
  return (
    <>
      <h1 className="font-display text-4xl font-extrabold leading-tight tracking-tight">
        Lost your <span className="text-accent">seed phrase</span>?
      </h1>
      <p className="mt-3 text-muted">Unlike crypto, we can actually get you back in.</p>
      <Card className="mt-8 space-y-2">
        <p className="text-3xl">🛟</p>
        <p className="font-semibold">Message Josh on Slack.</p>
        <p className="text-sm text-muted">
          He&apos;ll set a temporary password for you. Once you&apos;re in, change it under <strong className="text-text">Me → Change password</strong>.
        </p>
      </Card>
      <p className="mt-6 text-center text-muted">
        <Link href="/login" className="font-semibold text-primary">
          ← Back to log in
        </Link>
      </p>
    </>
  );
}
