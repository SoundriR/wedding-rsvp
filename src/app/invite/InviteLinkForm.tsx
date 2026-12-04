"use client";

import { Alert, Button, Container, Stack, Text, TextInput, Title } from "@mantine/core";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";

export default function InviteLinkForm() {
  const router = useRouter();
  const [token, setToken] = useState("");
  const [error, setError] = useState("");
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const normalized = token.trim();
    if (!/^[a-f0-9]{64}$/i.test(normalized)) {
      setError("Il codice non sembra valido. Apri il link completo ricevuto con il tuo invito.");
      return;
    }
    router.push(`/invite/${encodeURIComponent(normalized)}`);
  };

  return <Container size="sm" py={80}><form onSubmit={submit}><Stack>
    <Text ta="center" c="dimmed">ROBERTO &amp; SARA · 2 GIUGNO 2027</Text>
    <Title order={1} ta="center">Apri il tuo invito</Title>
    <Text ta="center">Usa il codice presente nel tuo link personale. Per proteggere la privacy degli invitati, non è possibile cercare un invito per nome.</Text>
    <TextInput label="Codice del tuo link" value={token} onChange={(event) => { setToken(event.currentTarget.value); setError(""); }} autoComplete="off" />
    {error && <Alert color="red">{error}</Alert>}
    <Button type="submit">Continua</Button>
    <Text size="sm" ta="center" c="dimmed">Se non hai il codice, contatta Roberto o Sara per ricevere nuovamente il tuo link.</Text>
  </Stack></form></Container>;
}
