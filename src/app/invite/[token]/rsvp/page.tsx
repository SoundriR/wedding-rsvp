import { Container, Stack } from "@mantine/core";
import { notFound } from "next/navigation";
import RsvpInvitation from "@spiel-wedding/features/RsvpForm/RsvpInvitation";
import { RSVP_TOKEN_PATTERN } from "@spiel-wedding/util/invitation";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "La tua partecipazione | Roberto & Sara",
  robots: { index: false, follow: false, noimageindex: true },
  referrer: "no-referrer",
};

export default function InviteRsvpPage({ params: { token } }: { params: { token: string } }) {
  if (!RSVP_TOKEN_PATTERN.test(token)) notFound();
  return <Container size="md" py="xl"><Stack>
    <RsvpInvitation token={token} />
  </Stack></Container>;
}
