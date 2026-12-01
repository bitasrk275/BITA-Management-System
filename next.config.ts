import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Headless Chrome for PDF downloads must stay outside the server bundle.
  serverExternalPackages: ["@sparticuz/chromium", "puppeteer-core"],
  experimental: {
    // PO files, certificates and site photos are uploaded through Server Actions (default limit 1 MB).
    serverActions: { bodySizeLimit: "6mb" },
  },
};

export default nextConfig;
