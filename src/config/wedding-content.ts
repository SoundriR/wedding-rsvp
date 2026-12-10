export const weddingContent = {
  couple: {
    fullName: "Roberto & Sara",
    names: ["Roberto", "Sara"],
  },
  date: {
    label: "2 giugno 2027",
    iso: "2027-06-02T00:00:00+02:00",
    day: "02",
    month: "06",
    shortYear: "27",
  },
  rsvp: {
    deadlineLabel: "30 aprile 2027",
    deadlineIso: "2027-05-01T00:00:00+02:00",
  },
  home: {
    hero: {
      eyebrow: "CON GIOIA VI INVITIAMO AL NOSTRO MATRIMONIO",
      note: "UNA GIORNATA DA RICORDARE",
      dayLink: "Scopri la giornata",
    },
    intro: {
      eyebrow: "UNA NUOVA AVVENTURA INSIEME",
      title: "Il nostro giorno speciale",
      description: "Siamo felici di festeggiare questo momento con le persone a cui vogliamo bene. Qui troverai tutte le informazioni per accompagnarci in questa giornata.",
    },
    agenda: [
      {
        number: "01",
        title: "Cerimonia",
        description: "Ci ritroveremo per celebrare il nostro sì.",
        detail: "Orario e luogo in aggiornamento",
      },
      {
        number: "02",
        title: "Festa",
        description: "Brindisi, buon cibo e una giornata da vivere insieme.",
        detail: "I dettagli seguiranno con l’invito",
      },
      {
        number: "03",
        title: "Come arrivare",
        description: "Stiamo preparando tutte le indicazioni per raggiungere la location.",
        detail: "Location in aggiornamento",
      },
    ],
    rsvp: {
      eyebrow: "CI SARAI?",
      title: "La tua presenza è il regalo più bello",
      introduction: "Conferma la partecipazione entro il",
      action: "Scopri la giornata",
      hint: "Il tuo invito personale si apre dal link ricevuto.",
    },
    faqs: [
      ["Entro quando devo confermare?", "Ti chiediamo di rispondere entro il 30 aprile 2027, usando il link personale ricevuto con l’invito."],
      ["Posso aggiornare la mia risposta?", "Sì. Puoi riaprire il tuo link personale e modificare la risposta fino alla scadenza."],
      ["Non trovo il mio link: cosa faccio?", "Scrivi direttamente a Roberto o Sara: ti invieremo di nuovo il tuo invito personale."],
    ],
    footer: {
      signoff: "Con affetto,",
      backToTop: "Torna all’inizio ↑",
    },
  },
  assets: {
    heroLeftFlower: "/assets/images/left-flower.webp",
    heroRightFlower: "/assets/images/right-flower.webp",
    photosDirectory: "/assets/images/",
  },
} as const;
