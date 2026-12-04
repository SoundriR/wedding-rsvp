import type { Metadata } from "next";
import InviteLinkForm from "./InviteLinkForm";

export const metadata: Metadata = {
  title: "Il tuo invito | Roberto & Sara",
  robots: { index: false, follow: false, noimageindex: true },
  referrer: "no-referrer",
};

export default function InvitePage() {
  return <InviteLinkForm />;
}
