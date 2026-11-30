"use client";
import { useEffect } from "react";
import { track } from "@/lib/analytics";

// Global click tracking for outbound and download actions. No-ops unless GA4
// is loaded (NEXT_PUBLIC_GA_ID set). Attached once per page load.
export default function AnalyticsEvents() {
  useEffect(() => {
    function onClick(event) {
      const anchor = event.target?.closest?.("a");
      if (!anchor) return;
      const href = anchor.getAttribute("href") || "";
      if (href.includes("wa.me")) {
        track("whatsapp_click", { link_url: href });
      } else if (anchor.hasAttribute("download") || /\.pdf($|\?)/i.test(href)) {
        track("download", { file: href });
      } else if (href.includes("lokdrishti.in")) {
        track("credit_click", { link_url: href });
      }
    }
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);
  return null;
}
