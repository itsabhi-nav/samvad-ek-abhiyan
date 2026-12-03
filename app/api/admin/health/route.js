// Protected health check: confirms admin auth + D1 binding work.
import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { getDB } from "@/lib/cf";

export const dynamic = "force-dynamic";

export async function GET(req) {
  const session = await requireAdminApi(req);
  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  let db = "not-configured";
  try {
    const binding = await getDB();
    if (binding) {
      const res = await binding.prepare("SELECT 1 AS ok").first();
      db = res?.ok === 1 ? "ok" : "no-result";
    }
  } catch {
    db = "error";
  }

  return NextResponse.json(
    { ok: true, admin: true, db },
    { headers: { "Cache-Control": "no-store" } }
  );
}
