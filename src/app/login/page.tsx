import { login } from "./actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Sign in", robots: { index: false } };

const ERRORS: Record<string, string> = {
  invalid: "That password is not correct.",
  limited: "Too many attempts. Wait 15 minutes, then try again.",
  config: "ADMIN_PASSWORD is not set on the server."
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;

  return (
    <div className="panel login">
      <h1>Sign in</h1>
      {error && ERRORS[error] ? <p className="notice error" role="alert">{ERRORS[error]}</p> : null}
      <form action={login} className="stack">
        <label>
          Password
          <input type="password" name="password" required autoFocus autoComplete="current-password" />
        </label>
        <button type="submit" className="primary">Sign in</button>
      </form>
    </div>
  );
}
