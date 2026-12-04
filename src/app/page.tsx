import Link from "next/link";
import { Anchor, Button } from "@mantine/core";
import WeddingCountdown from "./WeddingCountdown";
import classes from "./home.module.css";

const faqs = [
  ["Entro quando devo confermare?", "Ti chiediamo di rispondere entro il 30 aprile 2027, usando il link personale ricevuto con l’invito."],
  ["Posso aggiornare la mia risposta?", "Sì. Puoi riaprire il tuo link personale e modificare la risposta fino alla scadenza."],
  ["Non trovo il mio link: cosa faccio?", "Scrivi direttamente a Roberto o Sara: ti invieremo di nuovo il tuo invito personale."],
];

export default function Home() {
  return (
    <main className={classes.page}>
      <section className={classes.hero} aria-labelledby="hero-title">
        <div className={classes.heroContent}>
          <p className={classes.eyebrow}>CON GIOIA VI INVITIAMO AL NOSTRO MATRIMONIO</p>
          <h1 id="hero-title">Roberto <span>&amp;</span> Sara</h1>
          <p className={classes.heroDate}>2 giugno 2027</p>
          <a className={classes.heroLink} href="#giornata">Scopri la giornata <span aria-hidden="true">↓</span></a>
        </div>
        <span className={classes.heroNote}>UNA GIORNATA DA RICORDARE</span>
      </section>

      <section className={classes.intro}>
        <p className={classes.eyebrow}>UNA NUOVA AVVENTURA INSIEME</p>
        <h2>Il nostro giorno speciale</h2>
        <p>Siamo felici di festeggiare questo momento con le persone a cui vogliamo bene. Qui troverai tutte le informazioni per accompagnarci in questa giornata.</p>
        <div className={classes.dateMark} aria-label="2 giugno 2027"><span>02</span><i /> <span>06</span><i /> <span>27</span></div>
        <WeddingCountdown />
      </section>

      <section className={classes.details} id="giornata">
        <div className={classes.sectionHeading}><p className={classes.eyebrow}>IL 2 GIUGNO 2027</p><h2>La giornata</h2></div>
        <div className={classes.detailsGrid}>
          <article><span className={classes.detailNumber}>01</span><h3>Cerimonia</h3><p>Ci ritroveremo per celebrare il nostro sì.</p><p className={classes.detailPlaceholder}>Orario e luogo in aggiornamento</p></article>
          <article><span className={classes.detailNumber}>02</span><h3>Festa</h3><p>Brindisi, buon cibo e una giornata da vivere insieme.</p><p className={classes.detailPlaceholder}>I dettagli seguiranno con l’invito</p></article>
          <article><span className={classes.detailNumber}>03</span><h3>Come arrivare</h3><p>Stiamo preparando tutte le indicazioni per raggiungere la location.</p><p className={classes.detailPlaceholder}>Location in aggiornamento</p></article>
        </div>
      </section>

      <section className={classes.rsvp} id="rsvp">
        <p className={classes.eyebrow}>CI SARAI?</p><h2>La tua presenza è il regalo più bello</h2>
        <p>Conferma la partecipazione entro il <strong>30 aprile 2027</strong> attraverso il link personale del tuo invito.</p>
        <Button component={Link} href="/invite" size="md" radius="xl" className={classes.rsvpButton}>Apri il mio invito</Button>
        <small>Il link è personale e associato al tuo gruppo.</small>
      </section>

      <section className={classes.faq} id="faq">
        <p className={classes.eyebrow}>QUALCHE INFORMAZIONE</p><h2>Domande frequenti</h2>
        <div>{faqs.map(([question, answer]) => <details key={question}><summary>{question}</summary><p>{answer}</p></details>)}</div>
      </section>
      <footer className={classes.footer}><span>Con affetto,</span><strong>Roberto &amp; Sara</strong><Anchor component={Link} href="#hero-title">Torna all’inizio ↑</Anchor></footer>
    </main>
  );
}
