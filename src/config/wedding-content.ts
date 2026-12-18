export const weddingContent = {
  couple: {
    fullName: "Roberto & Sara",
    names: ["Roberto", "Sara"],
  },
  date: {
    label: "2 giugno 2027",
    iso: "2027-06-02T16:00:00+02:00",
    day: "02",
    month: "06",
    shortYear: "27",
  },
  rsvp: {
    deadlineLabel: "30 aprile 2027",
    editLabel: "2 maggio 2027",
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
      ["16:00–17:00","Cerimonia","Parco",73,66],
      ["17:00–20:00","Aperitivo e buffet","Grande quercia",36,44],
      ["20:00–21:30","Cena e intrattenimento","Sala principale",80,27],
      ["21:30–22:00","Taglio della torta","Pozzo",75,44],
      ["22:00–00:00","DJ set","Seconda sala",34,23],
    ],
    rsvp:{title:"La tua presenza è il regalo più bello"},
    faqs:[
      ["Dove si svolge la giornata?","La cerimonia e i festeggiamenti si terranno alla Tenuta La Quassa, a Ispra."],
      ["Posso modificare la risposta?","Sì, riapri il tuo link entro il 2 maggio 2027. La prima risposta va inviata entro il 30 aprile."],
      ["Come segnalo le esigenze alimentari?","Seleziona la presenza e scrivi le tue esigenze prima di confermare."],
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
