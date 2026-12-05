import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { qAll } from "@/lib/db";

export const dynamic = "force-dynamic";

const EXPORTS = {
  subscribers: {
    table: "subscribers",
    order: "created_at DESC",
    columns: ["name", "email", "phone", "address", "consent", "lang", "source", "created_at"],
  },
  enquiries: {
    table: "enquiries",
    order: "created_at DESC",
    columns: ["created_at", "type", "name", "email", "phone", "message", "initiative", "lang", "source", "read"],
  },
  audit: {
    table: "audit_log",
    order: "created_at DESC",
    columns: ["created_at", "admin", "action", "entity", "entity_id", "diff"],
  },
};

// Prevent spreadsheet formula injection and escape CSV.
function csvCell(value) {
  let s = value == null ? "" : String(value);
  s = s.replace(/\0/g, "");
  if (/^[\s\u0000-\u001f]*[=+\-@\t\r\n]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}

export async function GET(req, { params }) {
  const session = await requireAdminApi(req);
  if (!session) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const { type } = await params;
  const spec = EXPORTS[type];
  if (!spec) return NextResponse.json({ error: "unknown export" }, { status: 404 });

  let rows;
  try {
    rows = await qAll(`SELECT ${spec.columns.join(", ")} FROM ${spec.table} ORDER BY ${spec.order}`);
  } catch {
    return NextResponse.json({ error: "database error" }, { status: 503 });
  }

  const lines = [spec.columns.map(csvCell).join(",")];
  for (const row of rows) lines.push(spec.columns.map((c) => csvCell(row[c])).join(","));
  const body = `\uFEFF${lines.join("\r\n")}\r\n`;
  const date = new Date().toISOString().slice(0, 10);

  return new NextResponse(body, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="samvad-${type}-${date}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
