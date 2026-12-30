import { login } from "./actions";

export const dynamic = "force-dynamic";

export default async function LoginPage({
  searchParams
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const params = await searchParams;

  return (
    <div className="stack">
      <h1>Admin login</h1>

      {params.error ? <p className="error">{params.error}</p> : null}

      <form action={login} className="form-grid">
        <label>
          Password
          <input type="password" name="password" required autoComplete="current-password" />
        </label>
        <button type="submit" className="primary">Log in</button>
      </form>
    </div>
  );
}
