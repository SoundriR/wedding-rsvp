import { Alert, Text } from "@mantine/core";
import { SectionContainer, SectionTitle } from "@spiel-wedding/components/common";
import { IconInfoCircle } from "@tabler/icons-react";

const RSVP = (): React.JSX.Element => (
  <SectionContainer>
    <SectionTitle title="RSVP" id="rsvp" />
    <Text ta="center">
      Per confermare la partecipazione, apri il link personale ricevuto nell’invito. Ogni
      link è associato al tuo gruppo e può essere utilizzato per aggiornare le risposte.
    </Text>
    <Alert mt="md" variant="light" color="teal" icon={<IconInfoCircle />}>
      Se non trovi il link o non riesci ad aprirlo, contatta Roberto e Sara per riceverne uno nuovo.
    </Alert>
  </SectionContainer>
);

export default RSVP;
