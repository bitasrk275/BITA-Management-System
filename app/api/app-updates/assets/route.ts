import fs from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { isSafeSegment, updatesDir } from "@/lib/app-updates/server";

export const runtime = "nodejs";

const TYPES: Record<string, string> = {
  hbc: "application/javascript",
  js: "application/javascript",
  bundle: "application/javascript",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  gif: "image/gif",
  webp: "image/webp",
  ttf: "font/ttf",
  otf: "font/otf",
  json: "application/json",
};

// Files of a published app update (code bundle, images, fonts). Read-only, from APP_UPDATES_DIR.
export async function GET(req: Request) {
  const rel = new URL(req.url).searchParams.get("file") ?? "";
  const parts = rel.split("/");
  if (parts.length < 3 || !parts.every((p) => isSafeSegment(p))) {
    return NextResponse.json({ error: "Invalid file." }, { status: 400 });
  }
  const root = path.resolve(updatesDir());
  const full = path.resolve(root, ...parts);
  if (!full.startsWith(root + path.sep)) {
    return NextResponse.json({ error: "Invalid file." }, { status: 400 });
  }
  const data = await fs.readFile(full).catch(() => null);
  if (!data) return NextResponse.json({ error: "Not found." }, { status: 404 });
  const ext = path.extname(full).slice(1).toLowerCase();
  return new NextResponse(new Uint8Array(data), {
    status: 200,
    headers: {
      "content-type": TYPES[ext] ?? "application/octet-stream",
      // Update files never change once published (each update has its own folder).
      "cache-control": "public, max-age=31536000, immutable",
    },
  });
}
