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
import { weddingContent } from "@spiel-wedding/config/wedding-content";

export const metadata: Metadata = {
  title: `${weddingContent.couple.fullName} | ${weddingContent.date.label}`,
  description: `Con gioia vi invitiamo al matrimonio di ${weddingContent.couple.fullName}, il ${weddingContent.date.label}.`,
  creator: weddingContent.couple.fullName,
  keywords: [weddingContent.couple.fullName, "Matrimonio", weddingContent.date.label],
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
