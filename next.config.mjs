import withBundleAnalyzer from "@next/bundle-analyzer";

const bundleAnalyzer = withBundleAnalyzer({
  enabled: process.env.ANALYZE === "true",
});

const origin = process.env.APP_ORIGIN;
if (["preview", "production"].includes(process.env.VERCEL_ENV) ||
    (process.env.VERCEL && process.env.VERCEL_ENV !== "development")) {
  const project = /^https:\/\/([a-z0-9]{20})\.supabase\.co$/.exec(process.env.NEXT_PUBLIC_SUPABASE_URL)?.[1];
  function matches(jwt, role) {
    try {
      const claims = JSON.parse(Buffer.from(jwt.split(".")[1], "base64url"));
      return claims.role === role && claims.ref === project;
    } catch {
      return false;
    }
  }
  if (!project || !matches(process.env.SUPABASE_SERVICE_ROLE_KEY, "service_role") ||
      !matches(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, "anon") ||
      !["preview", "production"].includes(process.env.VERCEL_ENV) ||
      !/^https:\/\/(?:[a-z0-9-]+\.)+[a-z]{2,}$/.test(origin) ||
      /\.(localhost|local|internal)$/.test(origin) || new URL(origin).origin !== origin) {
    throw new Error("Invalid deployment origin or Supabase configuration");
  }
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  env: { CANONICAL_ORIGIN: origin || "" },
  async headers() {
    return [{
      source: "/:area(invite|rsvp|admin|login|guestList|api)/:path*",
      headers: [
        { key: "Cache-Control", value: "private, no-store" },
        { key: "Referrer-Policy", value: "no-referrer" },
        { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" },
      ],
    }];
  },
  agentRules: false,
  reactStrictMode: false,
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "qaobgjglyovmcaiiagyx.supabase.co",
      },
      {
        protocol: "https",
        hostname: "drive.google.com",
      },
    ],
    imageSizes: [16, 32, 48, 64],
    deviceSizes: [96, 128, 256, 384, 512, 640, 750, 828, 1080, 1200, 1920, 2048, 3840],
  },
  experimental: {
    agentUpgrade: false,
    // Mobile LAN blocks the HMR WebSocket. Keep dev hydration on the HTTP response.
    reactDebugChannel: false,
    optimizePackageImports: [
      "@hello-pangea/dnd",
      "@mantine/carousel",
      "@mantine/core",
      "@mantine/hooks",
      "@mantine/tiptap",
      "@react-email/components",
      "@supabase/ssr",
      "@supabase/supabase-js",
      "@tiptap/react",
      "dayjs",
      "embla-carousel-react",
      "framer-motion",
    ],
  },
};

export default bundleAnalyzer(nextConfig);
