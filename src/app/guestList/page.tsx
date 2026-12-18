import { Button, Container } from "@mantine/core";
import { redirect } from "next/navigation";
import { getAdminClient } from "@spiel-wedding/database/adminSession";
import { createClient } from "@spiel-wedding/database/server";
import GuestListTable from "@spiel-wedding/features/GuestListTable/GuestListTable";
import GuestManagement from "@spiel-wedding/features/GuestListTable/GuestManagement";

export const dynamic = "force-dynamic";

async function logout() {
  "use server";
  await createClient().auth.signOut({ scope: "local" });
  redirect("/admin");
}

export default async function GuestList() {
  if (!(await getAdminClient())) redirect("/admin");
  return (
    <Container fluid px={{ base: "sm", sm: "lg" }} py="lg" style={{ minWidth: 0 }}>
      <form action={logout}><Button type="submit" variant="subtle">Esci</Button></form>
      <GuestListTable />
      <GuestManagement />
    </Container>
  );
}
