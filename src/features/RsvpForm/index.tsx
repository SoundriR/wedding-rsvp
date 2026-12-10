"use client";

import { Alert, Button, Card, Group, Radio, Stack, Text, Textarea, Title } from "@mantine/core";
import { useForm } from "@mantine/form";
import { RsvpResponse, SubmitRsvpPayload, TokenRsvpGroup } from "@spiel-wedding/types/Guest";
import { useState } from "react";
import { weddingContent } from "@spiel-wedding/config/wedding-content";
import { guestGreeting } from "@spiel-wedding/util/invitation";

interface Props {
  token: string;
  invitation: TokenRsvpGroup;
  individual?: boolean;
}

const RsvpForm = ({ token, invitation, individual = false }: Props): JSX.Element => {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string>();
  const [saved, setSaved] = useState(false);
  const form = useForm<TokenRsvpGroup>({ initialValues: invitation });
  const groupName = invitation.guests
    .map((guest) => [guest.firstName, guest.lastName].filter(Boolean).join(" "))
    .filter(Boolean)
    .join(", ");

  const handleSubmit = async (values: TokenRsvpGroup) => {
    setSaving(true);
    setError(undefined);
    setSaved(false);
    const payload: SubmitRsvpPayload = {
      dietaryRestrictions: values.dietaryRestrictions ?? "",
      guests: values.guests.map((guest) => ({
        guest_id: guest.guest_id,
        event_responses: guest.event_responses.map(({ eventId, rsvp }) => ({ eventId, rsvp })),
      })),
    };

    try {
      const requestPayload = individual
        ? { dietaryRestrictions: values.dietaryRestrictions ?? "", event_responses: values.guests[0].event_responses.map(({ eventId, rsvp }) => ({ eventId, rsvp })) }
        : payload;
      const response = await fetch(`/api/rsvp/${encodeURIComponent(token)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(requestPayload),
      });
      const result = await response.json();
      if (!response.ok || result.success !== true) {
        setError(result.error ?? "Non è stato possibile salvare la risposta. Riprova.");
        return;
      }
      setSaved(true);
    } catch {
      setError("Connessione non riuscita. Le risposte sono ancora nel modulo; riprova.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={form.onSubmit(handleSubmit)}>
    <Stack>
      <Title order={1} ta="center">{individual ? guestGreeting(invitation.guests[0].nameUnknown ? null : invitation.guests[0].firstName) : "Conferma la tua partecipazione"}</Title>
      {!individual && <Text ta="center" c="dimmed">{groupName || "Il tuo gruppo"}</Text>}
      <Text>{individual ? "Seleziona una risposta per ciascun evento." : "Seleziona una risposta per ogni invitato e per ciascun evento a cui è associato."}</Text>
      <Text size="sm" c="dimmed" ta="center">Ti chiediamo di rispondere entro il {weddingContent.rsvp.deadlineLabel}. Potrai aggiornare le risposte fino a quella data.</Text>

      {invitation.events.length === 0 && (
        <Alert color="yellow">Non ci sono eventi RSVP configurati per questo invito. Contatta gli sposi.</Alert>
      )}

      <Textarea
        label="Esigenze alimentari o altre indicazioni"
        description={individual ? "Indica le tue esigenze alimentari. Facoltativo." : "Puoi lasciare una nota per il tuo gruppo. Facoltativo."}
        placeholder="Allergie, intolleranze o richieste particolari"
        maxLength={2000}
        autosize
        minRows={2}
        {...form.getInputProps("dietaryRestrictions")}
      />

      {form.values.events.map((event) => {
        const eventGuests = form.values.guests
          .map((guest, guestIndex) => ({ guest, guestIndex, responseIndex: guest.event_responses.findIndex((response) => response.eventId === event.event_id) }))
          .filter(({ responseIndex }) => responseIndex >= 0);
        if (eventGuests.length === 0) return null;

        return (
          <Card key={event.event_id} withBorder>
            <Stack gap="xs">
              <Title order={3}>{event.emoji} {event.title}</Title>
              <Text c="dimmed">{[event.date, event.time, event.location].filter(Boolean).join(" · ")}</Text>
              {eventGuests.map(({ guest, guestIndex, responseIndex }) => {
                    const displayName = guest.nameUnknown
                      ? "Invitato"
                      : [guest.firstName, guest.lastName].filter(Boolean).join(" ");
                    const path = `guests.${guestIndex}.event_responses.${responseIndex}.rsvp`;
                    return (
                      <Stack key={`${guest.guest_id}-${event.event_id}`} gap="xs" py="xs" style={{ borderTop: "1px solid var(--mantine-color-default-border)" }}>
                        <Text fw={500}>{displayName}</Text>
                          <Radio.Group
                            aria-label={`Risposta di ${displayName} per ${event.title}`}
                            {...form.getInputProps(path)}
                          >
                            <Group gap="md" wrap="wrap">
                              <Radio value={RsvpResponse.ACCEPTED} label="Parteciperò" />
                              <Radio value={RsvpResponse.DECLINED} label="Non parteciperò" />
                              <Radio value={RsvpResponse.NO_RESPONSE} label="Deciderò più avanti" />
                            </Group>
                          </Radio.Group>
                      </Stack>
                    );
                  })}
            </Stack>
          </Card>
        );
      })}

      {error && <Alert role="alert" color="red" title="Risposta non salvata">{error}</Alert>}
      {saved && <Alert role="status" color="teal" title="Grazie!">La tua risposta è stata salvata. Puoi riaprire questo link per aggiornarla.</Alert>}
      <Button type="submit" loading={saving} disabled={invitation.events.length === 0}>
        Salva RSVP
      </Button>
    </Stack>
    </form>
  );
};

export default RsvpForm;
