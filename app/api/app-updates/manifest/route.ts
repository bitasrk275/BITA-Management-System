import { NextResponse } from "next/server";
import { buildManifest, latestUpdateDir, multipart, signBody } from "@/lib/app-updates/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Expo Updates protocol: the technician app asks here on every launch whether a newer
// version of its code is published for its runtime version.
export async function GET(req: Request) {
  const url = new URL(req.url);
  const h = req.headers;
  const protocol = Number(h.get("expo-protocol-version") ?? "0");
  const platform = h.get("expo-platform") ?? url.searchParams.get("platform");
  const runtimeVersion = h.get("expo-runtime-version") ?? url.searchParams.get("runtime-version");
  if (platform !== "android" && platform !== "ios") {
    return NextResponse.json({ error: "Unsupported platform." }, { status: 400 });
  }
  if (!runtimeVersion) {
    return NextResponse.json({ error: "Missing runtime version." }, { status: 400 });
  }

  const common = {
    "expo-protocol-version": String(protocol >= 1 ? 1 : 0),
    "expo-sfv-version": "0",
    "cache-control": "private, max-age=0",
  };

  const noUpdate = async () => {
    if (protocol < 1) return new NextResponse(null, { status: 404, headers: common });
    const directive = JSON.stringify({ type: "noUpdateAvailable" });
    const signature = await signBody(directive);
    const { body, contentType } = multipart("directive", directive, signature);
    return new NextResponse(body, { status: 200, headers: { ...common, "content-type": contentType } });
  };

  const dir = await latestUpdateDir(runtimeVersion);
  if (!dir) return noUpdate();

  const publicBase = (process.env.APP_URL || url.origin).replace(/\/+$/, "");
  let manifest;
  try {
    manifest = await buildManifest(dir, platform, runtimeVersion, `${publicBase}/api/app-updates/assets`);
  } catch (err) {
    console.error("App update manifest failed", err);
    return noUpdate();
  }
  if (protocol >= 1 && h.get("expo-current-update-id") === manifest.id) return noUpdate();

  const json = JSON.stringify(manifest);
  const signature = await signBody(json);
  if (h.get("expo-expect-signature") && !signature) {
    return NextResponse.json({ error: "Update signing key is not configured on the server." }, { status: 500 });
  }
  const { body, contentType } = multipart("manifest", json, signature);
  return new NextResponse(body, { status: 200, headers: { ...common, "content-type": contentType } });
}
