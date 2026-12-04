import { Container } from "@mantine/core";
import RsvpInvitation from "@spiel-wedding/features/RsvpForm/RsvpInvitation";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "La tua partecipazione | Roberto & Sara",
  robots: { index: false, follow: false, noimageindex: true },
  referrer: "no-referrer",
};

export default function InviteTokenPage({ params }: { params: { token: string } }) {
  return <Container size="md" py="xl"><RsvpInvitation token={params.token} /></Container>;
}
