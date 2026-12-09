import Link from "next/link";
import { Suspense } from "react";
import { login } from "../actions";
import { AuthForm } from "../auth-form";

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <>
      <h1 className="font-display text-4xl font-extrabold leading-tight tracking-tight">
        GM, legend. <br />
        <span className="text-primary">Log in</span> to the party.
      </h1>
      <p className="mt-3 text-muted">Secret Santa, awards, the quiz and photo bingo, all in one place.</p>
      <div className="mt-8">
        <Suspense fallback={<AuthForm mode="login" action={login} />}>
          <LoginForm searchParams={searchParams} />
        </Suspense>
      </div>
      <p className="mt-6 text-center text-muted">
        New here?{" "}
        <Link href="/signup" className="font-semibold text-primary">
          Create an account
        </Link>
      </p>
    </>
  );
}

async function LoginForm({ searchParams }: Pick<PageProps<"/login">, "searchParams">) {
  const params = await searchParams;
  const next = typeof params.next === "string" ? params.next : undefined;
  const linkError =
    params.error === "link"
      ? "That link has expired or was already used. Log in or request a new one."
      : params.error === "removed"
        ? "That account has been removed. If that's a mistake, message Josh."
        : undefined;
  return <AuthForm mode="login" action={login} next={next} initialError={linkError} />;
}
