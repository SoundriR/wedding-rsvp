import PersonalInvitation from "./PersonalInvitation";

export const dynamic = "force-dynamic";
export const metadata = { robots: { index: false, follow: false }, referrer: "no-referrer" as const };

export default function Access() {
  return <PersonalInvitation />;
}
