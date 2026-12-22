import { getAdminClient } from "@spiel-wedding/database/adminSession";
import { createClient } from "@spiel-wedding/database/server";
import { LoginForm } from "@spiel-wedding/features/LoginForm";
import { redirect } from "next/navigation";

export default async function Admin() {
  if (await getAdminClient()) redirect("/guestList");
  const { data: { user } } = await (await createClient()).auth.getUser();
  return (
    <>
      {user && user.app_metadata?.role !== "admin" && <p role="alert">Accesso negato.</p>}
      <LoginForm />
    </>
  );
}
