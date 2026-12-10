import Link from "next/link";
import { Anchor, Button } from "@mantine/core";
import WeddingCountdown from "./WeddingCountdown";
import classes from "./home.module.css";
import { weddingContent } from "@spiel-wedding/config/wedding-content";

type Props = { admin?: boolean; invitation?: { greeting: string; href: string } };

export default function WeddingHome({ admin, invitation }: Props) {
  const { couple, date, home, rsvp, assets } = weddingContent;
  const flowerStyle = {
    "--home-flower-left": `url("${assets.heroLeftFlower}")`,
    "--home-flower-right": `url("${assets.heroRightFlower}")`,
  } as React.CSSProperties;

  return (
    <main className={classes.page} style={flowerStyle}>
      <section className={classes.hero} aria-labelledby="hero-title">
        <div className={classes.heroContent}>
          <p className={classes.eyebrow}>{home.hero.eyebrow}</p>
          <h1 id="hero-title">{couple.names[0]} <span>&amp;</span> {couple.names[1]}</h1>
          <p className={classes.heroDate}>{date.label}</p>
          {invitation ? <>
            <p className={classes.eyebrow}>{invitation.greeting}</p>
            <Link className={classes.heroLink} href={invitation.href} prefetch={false}>Conferma la partecipazione</Link>
          </> : <a className={classes.heroLink} href="#giornata">{home.hero.dayLink} <span aria-hidden="true">↓</span></a>}
        </div>
        <span className={classes.heroNote}>{home.hero.note}</span>
      </section>

      <section className={classes.intro}>
        <p className={classes.eyebrow}>{home.intro.eyebrow}</p>
        <h2>{home.intro.title}</h2>
        <p>{home.intro.description}</p>
        <div className={classes.dateMark} aria-label={date.label}><span>{date.day}</span><i /> <span>{date.month}</span><i /> <span>{date.shortYear}</span></div>
        <WeddingCountdown />
      </section>

      <section className={classes.details} id="giornata">
        <div className={classes.sectionHeading}><p className={classes.eyebrow}>IL {date.label.toLocaleUpperCase("it-IT")}</p><h2>La giornata</h2></div>
        <div className={classes.detailsGrid}>
          {home.agenda.map((item) => <article key={item.number}><span className={classes.detailNumber}>{item.number}</span><h3>{item.title}</h3><p>{item.description}</p><p className={classes.detailPlaceholder}>{item.detail}</p></article>)}
        </div>
      </section>

      <section className={classes.rsvp} id="rsvp">
        {admin ? <>
          <p className={classes.eyebrow}>GESTIONE INVITATI</p>
          <h2>Ogni presenza rende speciale questa giornata.</h2>
          <p>Consulta gli invitati e monitora le conferme di partecipazione.</p>
          <Button component={Link} href="/guestList" size="md" radius="xl" className={classes.rsvpButton}>Visualizza gli invitati</Button>
        </> : <>
        <p className={classes.eyebrow}>{home.rsvp.eyebrow}</p><h2>{home.rsvp.title}</h2>
        <p>{home.rsvp.introduction} <strong>{rsvp.deadlineLabel}</strong>.</p>
        <Button component={Link} href={invitation?.href ?? "#giornata"} prefetch={false} size="md" radius="xl" className={classes.rsvpButton}>{invitation ? "Conferma la partecipazione" : home.rsvp.action}</Button>
        {!invitation && <small>{home.rsvp.hint}</small>}
        </>}
      </section>

      <section className={classes.faq} id="faq">
        <p className={classes.eyebrow}>QUALCHE INFORMAZIONE</p><h2>Domande frequenti</h2>
        <div>{home.faqs.map(([question, answer]) => <details key={question}><summary>{question}</summary><p>{answer}</p></details>)}</div>
      </section>
      <footer className={classes.footer}><span>{home.footer.signoff}</span><strong>{couple.fullName}</strong><Anchor component={Link} href="#hero-title">{home.footer.backToTop}</Anchor></footer>
    </main>
  );
}
