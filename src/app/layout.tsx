import "@mantine/carousel/styles.css";
import "@mantine/charts/styles.css";
import {
  AppShell,
  AppShellFooter,
  AppShellHeader,
  AppShellMain,
  ColorSchemeScript,
} from "@mantine/core";
import "@mantine/core/styles.css";
import "@mantine/notifications/styles.css";
import { Footer } from "@spiel-wedding/components/footer";
import { Navbar } from "@spiel-wedding/components/navbar";
import { Metadata } from "next";
import localFont from "next/font/local";
import { Providers } from "./Providers";
import "./globals.css";
import { weddingContent } from "@spiel-wedding/config/wedding-content";

const editorial = localFont({
  src: [
    { path: "../../public/fonts/CormorantGaramond.woff2", weight: "300 700", style: "normal" },
    { path: "../../public/fonts/CormorantGaramond-Italic.woff2", weight: "300 700", style: "italic" },
  ],
  variable: "--font-cormorant",
  display: "swap",
});

const interfaceFont = localFont({
  src: "../../public/fonts/DMSans.woff2",
  weight: "100 1000",
  variable: "--font-dm-sans",
  display: "swap",
});

const preview = process.env.VERCEL_ENV === "preview";

export const metadata: Metadata = {
  metadataBase: process.env.APP_ORIGIN ? new URL(process.env.APP_ORIGIN) : undefined,
  title: `${weddingContent.couple.fullName} | ${weddingContent.date.label}`,
  description: `Con gioia vi invitiamo al matrimonio di ${weddingContent.couple.fullName}, il ${weddingContent.date.label}.`,
  openGraph: { title: weddingContent.couple.fullName, description: "Il nostro matrimonio", images: ["/assets/tenuta-la-quassa.png"] },
  creator: weddingContent.couple.fullName,
  keywords: [weddingContent.couple.fullName, "Matrimonio", weddingContent.date.label],
  robots: {
    index: !preview,
    follow: !preview,
    nocache: true,
    googleBot: {
      index: !preview,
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
    <html lang="it" data-mantine-color-scheme="light" className={`${editorial.variable} ${interfaceFont.variable}`}>
      <body>
        <ColorSchemeScript />
        <Providers>
          <AppShell header={{ height: "var(--wedding-header-height)" }}>
            <AppShellHeader>
              <Navbar />
            </AppShellHeader>
            <AppShellMain>{children}</AppShellMain>
            <AppShellFooter pos="relative" zIndex={10}>
              <Footer />
            </AppShellFooter>
          </AppShell>
        </Providers>

      </body>
    </html>
  );
}
