import Link from "next/link";
import { requestPasswordReset } from "../actions";
import { AuthForm } from "../auth-form";

export default function ForgotPasswordPage() {
  return (
    <>
      <h1 className="font-display text-4xl font-extrabold leading-tight tracking-tight">
        Lost your <span className="text-accent">seed phrase</span>?
      </h1>
      <p className="mt-3 text-muted">Unlike crypto, we can actually help. We&apos;ll email you a reset link.</p>
      <div className="mt-8">
        <AuthForm mode="forgot" action={requestPasswordReset} />
      </div>
      <p className="mt-6 text-center text-muted">
        <Link href="/login" className="font-semibold text-primary">
          ← Back to log in
        </Link>
      </p>
    </>
  );
}
