import "@mantine/carousel/styles.css";
import "@mantine/charts/styles.css";
import {
  AppShell,
  AppShellFooter,
  AppShellHeader,
  AppShellMain,
  ColorSchemeScript,
  rem,
} from "@mantine/core";
import "@mantine/core/styles.css";
import "@mantine/notifications/styles.css";
import { Footer } from "@spiel-wedding/components/footer";
import { Navbar } from "@spiel-wedding/components/navbar";
import { Metadata } from "next";
import { Providers } from "./Providers";
import SiteAnalytics from "./SiteAnalytics";
import "./globals.css";

export const metadata: Metadata = {
  title: "Roberto & Sara | 2 giugno 2027",
  description: "Con gioia vi invitiamo al matrimonio di Roberto e Sara, il 2 giugno 2027.",
  creator: "Roberto & Sara",
  keywords: ["Roberto e Sara", "Matrimonio", "2 giugno 2027"],
  robots: {
    index: true,
    follow: true,
    nocache: true,
    googleBot: {
      index: true,
      follow: false,
      noimageindex: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="it">
      <head>
        <ColorSchemeScript />
      </head>
      <body>
        <Providers>
          <AppShell header={{ height: rem(100) }}>
            <AppShellHeader>
              <Navbar />
            </AppShellHeader>
            <AppShellMain>{children}</AppShellMain>
            <AppShellFooter pos="relative" zIndex={10}>
              <Footer />
            </AppShellFooter>
          </AppShell>
        </Providers>
        <SiteAnalytics />
      </body>
    </html>
  );
}
