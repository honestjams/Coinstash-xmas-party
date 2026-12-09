import Link from "next/link";
import { signup } from "../actions";
import { AuthForm } from "../auth-form";

export default function SignupPage() {
  return (
    <>
      <h1 className="font-display text-4xl font-extrabold leading-tight tracking-tight">
        Get your <span className="text-primary">party pass</span> 🎟️
      </h1>
      <p className="mt-3 text-muted">
        Coinstash staff only. Use your <strong className="text-text">@coinstash.com.au</strong> email. Josh approves every sign-up before you&apos;re in.
      </p>
      <div className="mt-8">
        <AuthForm mode="signup" action={signup} />
      </div>
      <p className="mt-6 text-center text-muted">
        Already in?{" "}
        <Link href="/login" className="font-semibold text-primary">
          Log in
        </Link>
      </p>
    </>
  );
}
