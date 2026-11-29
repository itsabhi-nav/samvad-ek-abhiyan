export const dynamic = "force-dynamic";

export default function Login() {
  return (
    <main style={{ fontFamily: "system-ui, sans-serif", maxWidth: 360, margin: "4rem auto", padding: "0 1rem" }}>
      <h1>Admin login</h1>
      <form action="/api/admin/login" method="post" style={{ display: "grid", gap: "0.75rem" }}>
        <label>Username<input name="username" autoComplete="username" required style={{ display: "block", width: "100%" }} /></label>
        <label>Password<input name="password" type="password" autoComplete="current-password" required style={{ display: "block", width: "100%" }} /></label>
        <button type="submit">Log in</button>
      </form>
    </main>
  );
}
