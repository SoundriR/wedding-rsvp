"use client";

import { Alert, Button, Center, Loader, Stack, Text } from "@mantine/core";
import Link from "next/link";
import { TokenRsvpGroup, TokenRsvpIndividual } from "@spiel-wedding/types/Guest";
import { useEffect, useState } from "react";
import RsvpForm from "./index";

interface Props { token: string }

const RsvpInvitation = ({ token }: Props) => {
  const [invitation, setInvitation] = useState<(TokenRsvpGroup & { individual?: boolean }) | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>();

  useEffect(() => {
    let active = true;
    fetch(`/api/rsvp/${encodeURIComponent(token)}`, { cache: "no-store" })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error ?? "Invito non valido o non più disponibile.");
        if ("guest" in result) {
          const individual = result as TokenRsvpIndividual;
          return {
            individual: true,
            dietaryRestrictions: individual.dietaryRestrictions,
            events: individual.events,
            guests: [{ ...individual.guest, relationshipType: null, event_responses: individual.event_responses }],
          } as TokenRsvpGroup & { individual?: boolean };
        }
        return result as TokenRsvpGroup;
      })
      .then((result) => { if (active) setInvitation(result); })
      .catch((cause) => { if (active) setError(cause instanceof Error ? cause.message : "Impossibile caricare l'invito."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [token]);

  if (loading) return <Center mih={240} role="status" aria-live="polite"><Loader aria-label="Caricamento invito" /></Center>;
  if (error || !invitation) {
    return (
      <Stack>
        <Alert role="alert" color="yellow" title="Invito non disponibile">
          {error ?? "Invito non valido o non più disponibile."}
        </Alert>
        <Text ta="center">Contatta gli sposi per ricevere un nuovo link.</Text>
      </Stack>
    );
  }
  return <Stack>
    <Button component={Link} href={invitation.individual ? `/invite/${encodeURIComponent(token)}` : "/"} prefetch={false} variant="light">Torna alla home</Button>
    <RsvpForm token={token} invitation={invitation} individual={invitation.individual} />
  </Stack>;
};

export default RsvpInvitation;
