import { redirect } from "next/navigation";

// Keep previously distributed links working while the canonical URL is /invite/[token].
export default function LegacyRsvpTokenPage({ params }: { params: { token: string } }) {
  redirect(`/invite/${encodeURIComponent(params.token)}`);
}
