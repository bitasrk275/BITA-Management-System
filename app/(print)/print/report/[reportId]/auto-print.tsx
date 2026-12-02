"use client";

import { useEffect } from "react";

// Opens the browser print dialog once the report page has loaded (Print button on the review page).
export function AutoPrint() {
  useEffect(() => {
    const t = window.setTimeout(() => window.print(), 300);
    return () => window.clearTimeout(t);
  }, []);
  return null;
}
