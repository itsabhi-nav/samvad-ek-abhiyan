// Minimal admin shell. Real CRUD sections are added incrementally.
// Protected server-side: redirect to /admin/login when not authenticated.
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { verifySessionToken, COOKIE_NAME } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function Admin() {
  const h = await headers();
  const cookie = h.get("cookie") || "";
  const token = cookie.split(";").map((s) => s.trim()).find((s) => s.startsWith(`${COOKIE_NAME}=`))?.split("=")[1];
  if (!(await verifySessionToken(token ? decodeURIComponent(token) : null))) redirect("/admin/login");

  return (
    <main style={{ fontFamily: "system-ui, sans-serif", maxWidth: 960, margin: "2rem auto", padding: "0 1rem" }}>
      <h1>Samvad Admin</h1>
      <p>Backend + database (Cloudflare D1 + R2) scaffold is in place. CRUD sections coming.</p>
      <ul>
        <li>Stories &amp; categories</li>
        <li>Magazine issues (PDF → R2)</li>
        <li>Initiatives</li>
        <li>People / authors</li>
        <li>Pathshaala</li>
        <li>Site settings / SEO</li>
        <li>Media library</li>
        <li>Subscribers &amp; enquiries</li>
      </ul>
      <form action="/api/admin/logout" method="post"><button type="submit">Log out</button></form>
    </main>
  );
}
