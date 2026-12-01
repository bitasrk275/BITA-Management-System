import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";

// Over-the-air updates for the BITA technician app (Expo Updates protocol v1).
// Published updates live on the VPS, outside the app's releases:
//   $APP_UPDATES_DIR/<runtimeVersion>/<updateId>/  <- output of `expo export`, plus expoConfig.json
// The newest folder (by name, which starts with a timestamp) is served. Every answer is signed
// with the private key at $APP_UPDATES_PRIVATE_KEY, so phones accept only genuine updates.

export const updatesDir = () => process.env.APP_UPDATES_DIR || "/srv/bita/app-updates";

type ExportMetadata = {
  fileMetadata: Record<string, { bundle: string; assets: { path: string; ext: string }[] }>;
};

const SAFE_SEGMENT = /^[A-Za-z0-9._-]+$/;

export function isSafeSegment(value: string | null): value is string {
  return !!value && SAFE_SEGMENT.test(value) && value !== "." && value !== "..";
}

/** The newest published update folder for this runtime version, or null if there is none. */
export async function latestUpdateDir(runtimeVersion: string): Promise<string | null> {
  if (!isSafeSegment(runtimeVersion)) return null;
  const base = path.join(updatesDir(), runtimeVersion);
  const entries = await fs.readdir(base, { withFileTypes: true }).catch(() => []);
  const names = entries.filter((e) => e.isDirectory() && isSafeSegment(e.name)).map((e) => e.name).sort();
  const newest = names.at(-1);
  return newest ? path.join(base, newest) : null;
}

function base64Url(buf: Buffer): string {
  return buf.toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/** Stable UUID-shaped id derived from the launch bundle's hash. */
function uuidFromHash(hex: string): string {
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
}

const MIME: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  gif: "image/gif",
  webp: "image/webp",
  svg: "image/svg+xml",
  ttf: "font/ttf",
  otf: "font/otf",
  json: "application/json",
};

async function assetEntry(updateDir: string, relPath: string, ext: string | null, assetUrlBase: string, isLaunch: boolean) {
  const file = await fs.readFile(path.join(updateDir, relPath));
  const sha256 = crypto.createHash("sha256").update(file).digest();
  const md5 = crypto.createHash("md5").update(file).digest("hex");
  const rel = path.relative(updatesDir(), path.join(updateDir, relPath)).split(path.sep).join("/");
  return {
    hash: base64Url(sha256),
    key: md5,
    fileExtension: isLaunch ? ".bundle" : ext ? `.${ext}` : undefined,
    contentType: isLaunch ? "application/javascript" : (ext && MIME[ext.toLowerCase()]) || "application/octet-stream",
    url: `${assetUrlBase}?file=${encodeURIComponent(rel)}`,
    _sha256Hex: sha256.toString("hex"),
  };
}

export async function buildManifest(updateDir: string, platform: string, runtimeVersion: string, assetUrlBase: string) {
  const metadata = JSON.parse(await fs.readFile(path.join(updateDir, "metadata.json"), "utf8")) as ExportMetadata;
  const platformMeta = metadata.fileMetadata[platform];
  if (!platformMeta) throw new Error(`No ${platform} bundle in this update.`);
  const expoConfig = JSON.parse(await fs.readFile(path.join(updateDir, "expoConfig.json"), "utf8").catch(() => "{}"));
  const stat = await fs.stat(path.join(updateDir, "metadata.json"));

  const launch = await assetEntry(updateDir, platformMeta.bundle, null, assetUrlBase, true);
  const assets = await Promise.all(
    platformMeta.assets.map((a) => assetEntry(updateDir, a.path, a.ext, assetUrlBase, false)),
  );
  const strip = ({ _sha256Hex, ...rest }: typeof launch) => {
    void _sha256Hex;
    return rest;
  };
  return {
    id: uuidFromHash(launch._sha256Hex),
    createdAt: stat.mtime.toISOString(),
    runtimeVersion,
    launchAsset: strip(launch),
    assets: assets.map(strip),
    metadata: {},
    extra: { expoClient: expoConfig },
  };
}

/** `sig="…", keyid="main"` for the expo-signature header (RSA-SHA256 over the exact body). */
export async function signBody(body: string): Promise<string | null> {
  const keyPath = process.env.APP_UPDATES_PRIVATE_KEY;
  if (!keyPath) return null;
  const key = await fs.readFile(keyPath, "utf8");
  const sig = crypto.createSign("RSA-SHA256").update(body, "utf8").sign(key, "base64");
  return `sig="${sig}", keyid="main"`;
}

/** multipart/mixed response with one JSON part (manifest or directive), as the protocol expects. */
export function multipart(partName: "manifest" | "directive", json: string, signature: string | null) {
  const boundary = `bita-${crypto.randomBytes(12).toString("hex")}`;
  const headers = [
    `Content-Type: application/json; charset=utf-8`,
    `Content-Disposition: form-data; name="${partName}"`,
    ...(signature ? [`expo-signature: ${signature}`] : []),
  ];
  const body =
    `--${boundary}\r\n${headers.join("\r\n")}\r\n\r\n${json}\r\n` +
    `--${boundary}\r\nContent-Type: application/json\r\nContent-Disposition: form-data; name="extensions"\r\n\r\n{"assetRequestHeaders":{}}\r\n` +
    `--${boundary}--\r\n`;
  return { body, contentType: `multipart/mixed; boundary=${boundary}` };
}
