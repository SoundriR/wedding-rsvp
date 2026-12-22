"use client";

import { ActionIcon, Button, Group, Modal, Stack, Text, TextInput, Tooltip } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { showNotification } from "@mantine/notifications";
import { IconLink } from "@tabler/icons-react";
import { useState } from "react";
import { invitationUrl } from "@spiel-wedding/util/invitation";

export interface TokenStatus {
  group_id: string;
  expires_at: string | null;
  revoked_at: string | null;
}

interface Props {
  groupId: string;
  status?: TokenStatus;
  onRefresh: () => Promise<void>;
}

const RsvpTokenControl = ({ groupId, status, onRefresh }: Props) => {
  const [opened, { open, close }] = useDisclosure(false);
  const [expiry, setExpiry] = useState(() => {
    const date = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
    return date.toISOString().slice(0, 16);
  });
  const [link, setLink] = useState<string>();
  const [busy, setBusy] = useState(false);
  const expired = !!status?.expires_at && new Date(status.expires_at).getTime() <= Date.now();
  const statusLabel = !status ? "Link non generato" : status.revoked_at ? "Link revocato" : expired ? "Link scaduto" : "Link attivo";

  const generate = async () => {
    setBusy(true);
    try {
      const response = await fetch("/api/admin/rsvp-token", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ groupId, expiresAt: new Date(expiry).toISOString() }),
      });
      const result = await response.json();
      if (!response.ok || typeof result.token !== "string") throw new Error(result.error ?? "Generazione non riuscita.");
      setLink(invitationUrl(process.env.CANONICAL_ORIGIN || window.location.origin, result.token));
      await onRefresh();
      showNotification({ color: "teal", message: "Nuovo link RSVP generato; il link precedente è stato revocato." });
    } catch (error) {
      showNotification({ color: "red", message: error instanceof Error ? error.message : "Generazione non riuscita." });
    } finally {
      setBusy(false);
    }
  };

  const copyLink = async () => {
    if (!link) return;
    try {
      await navigator.clipboard.writeText(link);
      showNotification({ color: "teal", message: "Link copiato. Questa è l’unica visualizzazione del token." });
      setLink(undefined);
      close();
    } catch {
      showNotification({ color: "red", message: "Copia automatica non disponibile; copia il link mostrato." });
    }
  };

  return (
    <>
      <Tooltip label={statusLabel}>
        <ActionIcon aria-label={`Gestisci invito RSVP: ${statusLabel}`} onClick={() => { setLink(undefined); open(); }} variant="subtle">
          <IconLink />
        </ActionIcon>
      </Tooltip>
      <Modal opened={opened} onClose={() => { setLink(undefined); close(); }} title="Link RSVP personale" centered>
        <Stack>
          <Text size="sm">Stato attuale: <b>{statusLabel}</b>. Generare un nuovo link revoca quello precedente.</Text>
          <TextInput type="datetime-local" label="Scadenza" value={expiry} onChange={(event) => setExpiry(event.currentTarget.value)} disabled={!!link} />
          {link && <TextInput label="Link personale (visibile una sola volta)" value={link} readOnly />}
          <Group justify="flex-end">
            {link ? (
              <Button onClick={copyLink}>Copia link e chiudi</Button>
            ) : (
              <Button loading={busy} onClick={generate}>Genera link</Button>
            )}
          </Group>
        </Stack>
      </Modal>
    </>
  );
};

export default RsvpTokenControl;
