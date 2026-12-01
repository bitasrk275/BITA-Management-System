import fs from "node:fs";
import type { Browser } from "puppeteer-core";

// Prints one of our own print pages (/print/...) to PDF with headless Chrome, so a
// downloaded PDF looks exactly like the page the office sees. The caller's login
// cookies are passed on, so the print page runs under the same permissions.

const LOCAL_CHROME_PATHS = [
  process.env.CHROME_EXECUTABLE_PATH,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
].filter((p): p is string => Boolean(p));

async function launchBrowser(): Promise<Browser> {
  const puppeteer = (await import("puppeteer-core")).default;
  const localPath = LOCAL_CHROME_PATHS.find((p) => fs.existsSync(p));
  // Vercel has no Chrome installed; use the packaged serverless build there.
  if (process.env.VERCEL || !localPath) {
    const chromium = (await import("@sparticuz/chromium")).default;
    return puppeteer.launch({
      args: chromium.args,
      executablePath: await chromium.executablePath(),
      headless: true,
    });
  }
  return puppeteer.launch({
    executablePath: localPath,
    headless: true,
    args: ["--no-sandbox", "--disable-gpu"],
  });
}

function parseCookies(header: string | null): { name: string; value: string }[] {
  if (!header) return [];
  return header
    .split(";")
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => {
      const i = part.indexOf("=");
      return i > 0 ? { name: part.slice(0, i), value: part.slice(i + 1) } : null;
    })
    .filter((c): c is { name: string; value: string } => c !== null);
}

/** Renders `path` (e.g. "/print/report/<id>") on this site as an A4 PDF. */
export async function renderPagePdf(req: Request, path: string): Promise<Uint8Array> {
  // On the VPS the app prints from its own local address (PDF_RENDER_ORIGIN), skipping the internet round trip.
  const origin = (process.env.PDF_RENDER_ORIGIN || new URL(req.url).origin).replace(/\/+$/, "");
  const browser = await launchBrowser();
  try {
    const page = await browser.newPage();
    const cookies = parseCookies(req.headers.get("cookie"));
    if (cookies.length > 0) {
      await browser.setCookie(...cookies.map((c) => ({ ...c, domain: new URL(origin).hostname, path: "/" })));
    }
    const res = await page.goto(origin + path, { waitUntil: "networkidle0", timeout: 45000 });
    if (!res || !res.ok()) {
      throw new Error(`Print page returned ${res?.status() ?? "no response"}`);
    }
    await page.evaluate(() => document.fonts.ready);
    const pdf = await page.pdf({ format: "A4", printBackground: true, preferCSSPageSize: true });
    return new Uint8Array(pdf);
  } finally {
    await browser.close();
  }
}
