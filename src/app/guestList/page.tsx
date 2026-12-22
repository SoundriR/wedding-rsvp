import { redirect } from "next/navigation";
import { getAdminClient } from "@spiel-wedding/database/adminSession";
import { createClient } from "@spiel-wedding/database/server";
import GuestManagement from "@spiel-wedding/features/GuestListTable/GuestManagement";

export const dynamic = "force-dynamic";

async function logout() {
  "use server";
  await (await createClient()).auth.signOut({ scope: "local" });
  redirect("/admin");
}

export default async function GuestList() {
  if (!(await getAdminClient())) redirect("/admin");
  return <GuestManagement logout={logout} publicOrigin={process.env.APP_ORIGIN} />;
}
