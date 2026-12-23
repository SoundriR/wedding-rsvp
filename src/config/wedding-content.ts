const entrance = {
  street: "Via Milano",
  town: "Ispra (VA)",
  latitude: 45.804404,
  longitude: 8.609368,
};

export const weddingContent = {
  couple: {
    fullName: "Roberto & Sara",
    names: ["Roberto", "Sara"],
  },
  venue: {
    name: "Tenuta La Quassa",
    officialAddress: "Via Luigi Cadorna 327, 21027 Ispra (VA)",
    entrance: {
      ...entrance,
      label: `Ingresso invitati · ${entrance.street}, ${entrance.town}`,
      directions: `https://www.google.com/maps/dir/?api=1&destination=${entrance.latitude}%2C${entrance.longitude}&travelmode=driving`,
    },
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
    overnight: {
      eyebrow: "UN PENSIERO SPECIALE PER TE",
      title: "Una notte con noi",
      welcome: "Per rendere ancora più speciale questa giornata, abbiamo il piacere di ospitarti a Tenuta La Quassa per la notte del nostro matrimonio.",
      gift: "Un piccolo regalo da parte nostra, per prolungare la magia di questa giornata e risvegliarci insieme nella splendida cornice della tenuta.",
      night: "Notte tra il 2 e il 3 giugno 2027",
      closing: "Con affetto, Roberto & Sara",
    },
    agenda: [
      ["16:00–17:00","Cerimonia","Parco",73,66],
      ["17:00–20:00","Aperitivo e buffet","Grande quercia",36,44],
      ["20:00–21:30","Cena e intrattenimento","Sala principale",80,27],
      ["21:30–22:00","Taglio della torta","Pozzo",63,44],
      ["22:00–00:00","DJ set","Seconda sala",34,23],
    ],
    rsvp:{title:"La tua presenza è il regalo più bello"},
    weddingGift: {
      title: "Un pensiero per noi",
      presence: "Il regalo più bello sarà avervi accanto nel giorno del nostro matrimonio.",
      dedication: "Se desiderate farci un pensiero, potrete contribuire ai sogni e ai progetti che ci aspettano nella nostra nuova vita insieme.",
      signature: "Con affetto, Roberto & Sara",
      open: "Coordinate per il bonifico",
      close: "Nascondi coordinate",
      accountHolder: "Intestatario",
      iban: "IBAN",
      copy: "Copia IBAN",
      copied: "IBAN copiato",
      copyError: "Puoi selezionare e copiare l’IBAN manualmente.",
      reasonLabel: "Causale suggerita (facoltativa)",
      reason: "Regalo di nozze Roberto e Sara",
      demo: "IBAN dimostrativo non valido",
    },
    faqs:[
      ["Dove si svolge la giornata?","La cerimonia e i festeggiamenti si terranno alla Tenuta La Quassa, a Ispra."],
      ["Posso modificare la risposta?","Riapri il tuo link e seleziona «Modifica risposta» se disponibile. Per qualsiasi necessità, contattaci."],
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
