import { Container } from "@mantine/core";
import GuestListTable from "@spiel-wedding/features/GuestListTable/GuestListTable";
import GuestManagement from "@spiel-wedding/features/GuestListTable/GuestManagement";

export const dynamic = "force-dynamic";

export default async function GuestList() {
  return (
    <Container fluid m="lg">
      <GuestListTable />
      <GuestManagement />
    </Container>
  );
}
