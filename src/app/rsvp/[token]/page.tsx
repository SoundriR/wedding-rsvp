import { redirect } from "next/navigation";

export default function LegacyRsvpTokenPage({ params }: { params: { token: string } }) {
  redirect(`/invite/${encodeURIComponent(params.token)}/rsvp`);
}
