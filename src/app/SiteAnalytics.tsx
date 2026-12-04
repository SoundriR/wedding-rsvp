"use client";

import { Analytics } from "@vercel/analytics/react";
import { usePathname } from "next/navigation";

export default function SiteAnalytics() {
  const pathname = usePathname();
  // Invitation URLs carry a bearer token; do not send them to analytics.
  if (pathname?.startsWith("/invite/") || pathname?.startsWith("/rsvp/")) return null;
  return <Analytics />;
}
