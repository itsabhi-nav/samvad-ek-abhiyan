import Link from "next/link";
import { adminConfigured } from "@/lib/auth";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Admin login",
  robots: { index: false, follow: false },
};

const MESSAGES = {
  "1": "Incorrect username or password.",
  rate: "Too many login attempts. Please try again in 15 minutes.",
  config: "Admin login is not configured. Please contact the site administrator.",
};

export default async function Login({ searchParams }) {
  const sp = await searchParams;
  const error = typeof sp?.error === "string" ? sp.error : null;
  const message = error ? MESSAGES[error] || "Login failed." : null;
  const configured = adminConfigured();

  return (
    <main
      className="admin-login"
      style={{
        fontFamily: "system-ui, sans-serif",
        maxWidth: 380,
        margin: "7vh auto",
        padding: "0 1rem",
        color: "#1d1c1a",
      }}
    >
      <p style={{ margin: "0 0 8px", fontSize: 13, letterSpacing: "0.08em", textTransform: "uppercase", color: "#6b6862" }}>
        Samvad Admin
      </p>
      <h1 style={{ margin: "0 0 18px", fontSize: 28 }}>Log in</h1>

      {message ? (
        <p
          role="alert"
          style={{
            background: "#fbeaea",
            border: "1px solid #efc9c9",
            padding: "10px 12px",
            borderRadius: 8,
            fontSize: 14,
          }}
        >
          {message}
        </p>
      ) : null}

      {!configured ? (
        <p
          style={{
            background: "#fff6df",
            border: "1px solid #ecd9a3",
            padding: "10px 12px",
            borderRadius: 8,
            fontSize: 13,
            lineHeight: 1.5,
          }}
        >
          Setup needed: set <code>ADMIN_PASSWORD_HASH</code> (preferred) or{" "}
          <code>ADMIN_PASSWORD</code>, plus <code>SESSION_SECRET</code>, in the server
          environment.
        </p>
      ) : null}

      <form
        action="/api/admin/login"
        method="post"
        style={{ display: "grid", gap: "0.9rem", marginTop: 18 }}
      >
        <label style={{ display: "grid", gap: 6, fontSize: 14, fontWeight: 600 }}>
          Username
          <input
            name="username"
            autoComplete="username"
            required
            style={{ padding: "10px 11px", border: "1px solid #d8d3c8", borderRadius: 6, font: "inherit" }}
          />
        </label>
        <label style={{ display: "grid", gap: 6, fontSize: 14, fontWeight: 600 }}>
          Password
          <input
            name="password"
            type="password"
            autoComplete="current-password"
            required
            style={{ padding: "10px 11px", border: "1px solid #d8d3c8", borderRadius: 6, font: "inherit" }}
          />
        </label>
        <button
          type="submit"
          style={{
            padding: "11px 14px",
            border: 0,
            borderRadius: 6,
            background: "#8a1c1c",
            color: "#fff",
            font: "inherit",
            fontWeight: 600,
            cursor: "pointer",
          }}
        >
          Log in
        </button>
      </form>

      <p style={{ marginTop: 22, fontSize: 13 }}>
        <Link href="/" style={{ color: "#8a1c1c" }}>
          ← Back to site
        </Link>
      </p>
    </main>
  );
}
