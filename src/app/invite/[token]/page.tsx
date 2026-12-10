import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import WeddingHome from "../../WeddingHome";
import { consumeRsvpRateLimit, readRsvpGroup, readRsvpGuest } from "@spiel-wedding/database/rsvpService";
import { guestGreeting, RSVP_TOKEN_PATTERN } from "@spiel-wedding/util/invitation";

export const metadata: Metadata = {
  title: "Il tuo invito | Roberto & Sara",
  robots: { index: false, follow: false, noimageindex: true },
  referrer: "no-referrer",
};

export default async function InviteTokenPage({ params: { token } }: { params: { token: string } }) {
  if (!RSVP_TOKEN_PATTERN.test(token)) notFound();
  const requestHeaders = headers();
  const ip = requestHeaders.get("x-forwarded-for")?.split(",")[0]?.trim()
    ?? requestHeaders.get("x-real-ip") ?? "unknown";
  if (!(await consumeRsvpRateLimit(token, ip, "read"))) notFound();

  const individual = await readRsvpGuest(token) as { guest?: { firstName?: string; nameUnknown?: boolean } } | null;
  if (!individual?.guest) {
    if (await readRsvpGroup(token)) redirect(`/invite/${token}/rsvp`);
    notFound();
  }
  const guest = individual.guest;
  return <WeddingHome invitation={{ href: `/invite/${token}/rsvp`, greeting: guestGreeting(guest.nameUnknown ? null : guest.firstName) }} />;
}
