import { NextResponse } from "next/server";
import { requireAdminApi, verifyCsrf } from "@/lib/auth";
import { getMEDIA, cfEnv } from "@/lib/cf";
import { qRun } from "@/lib/db";
import { logAudit } from "@/lib/audit";

export const dynamic = "force-dynamic";

const IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/avif", "image/gif"]);
const PDF_TYPE = "application/pdf";
const EXT = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
  "image/gif": "gif",
  [PDF_TYPE]: "pdf",
};
const MAX_IMAGE = 10 * 1024 * 1024;
const MAX_PDF = 25 * 1024 * 1024;

function matchesType(bytes, type) {
  const starts = (...signature) => signature.every((b, i) => bytes[i] === b);
  const ascii = (start, end) => String.fromCharCode(...bytes.subarray(start, end));
  if (type === "image/jpeg") return starts(0xff, 0xd8, 0xff);
  if (type === "image/png") return starts(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a);
  if (type === "image/gif") return ["GIF87a", "GIF89a"].includes(ascii(0, 6));
  if (type === "image/webp") return ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP";
  if (type === "image/avif") return ascii(4, 8) === "ftyp" && /avif|avis/.test(ascii(8, Math.min(bytes.length, 64)));
  if (type === PDF_TYPE) return ascii(0, Math.min(bytes.length, 1024)).includes("%PDF-");
  return false;
}

function wantsJson(req) {
  return (req.headers.get("accept") || "").includes("application/json");
}

function fail(req, code, status = 400) {
  if (wantsJson(req)) return NextResponse.json({ error: code }, { status });
  return NextResponse.redirect(new URL(`/admin/media?error=${code}`, req.url), { status: 303 });
}

export async function POST(req) {
  const session = await requireAdminApi(req);
  if (!session) {
    return wantsJson(req)
      ? NextResponse.json({ error: "unauthorized" }, { status: 401 })
      : NextResponse.redirect(new URL("/admin/login", req.url), { status: 303 });
  }

  const form = await req.formData().catch(() => null);
  if (!form) return fail(req, "validation", 400);
  if (!(await verifyCsrf(req, form.get("_csrf")))) return fail(req, "csrf", 403);

  const file = form.get("file");
  if (!file || typeof file.arrayBuffer !== "function") {
    return fail(req, "validation", 400);
  }

  const type = String(file.type || "");
  if (type !== PDF_TYPE && !IMAGE_TYPES.has(type)) return fail(req, "upload", 415);

  const isPdf = type === PDF_TYPE;
  if (isPdf && file.size > MAX_PDF) return fail(req, "upload", 413);
  if (!isPdf && file.size > MAX_IMAGE) return fail(req, "upload", 413);
  if (!file.size) return fail(req, "validation", 400);

  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!matchesType(bytes, type)) return fail(req, "upload", 415);

  const bucket = await getMEDIA();
  if (!bucket) return fail(req, "r2", 503);

  const now = new Date();
  const yyyy = String(now.getUTCFullYear());
  const mm = String(now.getUTCMonth() + 1).padStart(2, "0");
  const safeName = String(file.name || "file")
    .replace(/[^a-zA-Z0-9._-]/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(-80) || "file";
  const ext = EXT[type] || (isPdf ? "pdf" : "bin");
  const key = `uploads/${yyyy}/${mm}/${crypto.randomUUID()}-${safeName.replace(/\.[^.]+$/, "")}.${ext}`;

  let publicUrl;
  try {
    await bucket.put(key, bytes, {
      httpMetadata: { contentType: type },
    });
    const env = await cfEnv();
    const base = String(env.MEDIA_PUBLIC_URL || "").replace(/\/+$/, "");
    publicUrl = base ? `${base}/${key}` : `/api/media/${key}`;
  } catch (e) {
    console.warn("[admin/upload] failed:", e?.message || e);
    return fail(req, "upload", 500);
  }

  const id = `media_${crypto.randomUUID().slice(0, 8)}`;
  const title = String(form.get("title") || "").trim() || null;

  try {
    await qRun(
      `INSERT INTO media (id, kind, r2_key, url, filename, mime, bytes, title)
       VALUES (?,?,?,?,?,?,?,?)`,
      [id, isPdf ? "pdf" : "image", key, publicUrl, file.name || safeName, type, file.size, title]
    );
  } catch (e) {
    console.warn("[admin/upload] db insert failed:", e?.message || e);
    try { await bucket.delete(key); } catch (cleanupError) {
      console.error("[admin/upload] orphan cleanup failed:", cleanupError?.message || cleanupError);
    }
    return fail(req, "db", 500);
  }

  await logAudit({ admin: session.sub, action: "upload", entity: "media", entityId: id, diff: { key } });

  if (wantsJson(req)) return NextResponse.json({ ok: true, id, url: publicUrl, key });
  return NextResponse.redirect(new URL("/admin/media?saved=1", req.url), { status: 303 });
}
