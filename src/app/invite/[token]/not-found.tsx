"use client";
import Link from "next/link";
import { Alert, Button, Container, Stack, Text } from "@mantine/core";

export default function InvitationNotFound() {
  return <Container size="sm" py="xl"><Stack>
    <Alert color="yellow" title="Invito non disponibile">Il link non è valido o non è più disponibile.</Alert>
    <Text>Contatta gli sposi per ricevere un nuovo link.</Text>
    <Button component={Link} href="/" variant="light">Torna alla home</Button>
  </Stack></Container>;
}
