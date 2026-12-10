import WeddingHome from "./WeddingHome";
import { getAdminClient } from "@spiel-wedding/database/adminSession";

export default async function Home() {
  return <WeddingHome admin={!!(await getAdminClient())} />;
}
