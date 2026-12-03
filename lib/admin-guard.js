// Page-level auth guard for the admin route group.
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { verifySessionToken, readCookieFromHeader, csrfForToken } from "./auth.js";

export async function getPageAuth() {
  const h = await headers();
  const token = readCookieFromHeader(h.get("cookie"));
  const session = await verifySessionToken(token);
  if (!session) return null;
  return { session, token, csrf: await csrfForToken(token) };
}

export async function requirePageAdmin() {
  const auth = await getPageAuth();
  if (!auth) redirect("/admin/login");
  return auth;
}
