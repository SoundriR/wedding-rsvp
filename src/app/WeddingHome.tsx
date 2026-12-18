import Link from "next/link";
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
    <div className={classes.page} style={flowerStyle}>
      <section className={classes.hero} id="inizio" aria-labelledby="hero-title">
        <div className={classes.heroContent}>
          <p className={classes.eyebrow}>{home.hero.eyebrow}</p>
          <h1 id="hero-title">
            {couple.names[0]} <em>&amp;</em> {couple.names[1]}
          </h1>
          <time className={classes.heroDate} dateTime={date.iso}>{date.label}</time>
          {invitation && <p className={classes.greeting}>{invitation.greeting}</p>}
          <div className={classes.heroActions}>
            {invitation && (
              <Link className={classes.button} href={invitation.href} prefetch={false}>
                Conferma la partecipazione
              </Link>
            )}
            <a className={classes.textLink} href="#giornata">
              {home.hero.dayLink} <span aria-hidden="true">↓</span>
            </a>
          </div>
          <p className={classes.heroNote}>{home.hero.note}</p>
        </div>
      </section>

      <section className={classes.intro} aria-labelledby="intro-title">
        <p className={classes.eyebrow}>{home.intro.eyebrow}</p>
        <h2 id="intro-title">{home.intro.title}</h2>
        <p className={classes.bodyCopy}>{home.intro.description}</p>
        <time className={classes.dateMark} dateTime={date.iso} aria-label={date.label}>
          <span aria-hidden="true">{date.day} / {date.month} / {date.shortYear}</span>
        </time>
        <WeddingCountdown />
      </section>

      <section className={classes.details} id="giornata" aria-labelledby="day-title">
        <div className={classes.sectionHeading}>
          <p className={classes.eyebrow}>Il {date.label}</p>
          <h2 id="day-title">La giornata</h2>
        </div>
        <ol className={classes.detailsGrid} role="list">
          {home.agenda.map((item) => (
            <li key={item.number}>
              <span className={classes.detailNumber} aria-hidden="true">{item.number}</span>
              <div>
                <h3>{item.title}</h3>
                <p>{item.description}</p>
                <p className={classes.detailPlaceholder}>{item.detail}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className={classes.rsvp} id="rsvp" aria-labelledby="rsvp-title">
        {admin ? (
          <>
            <p className={classes.eyebrow}>Gestione invitati</p>
            <h2 id="rsvp-title">Ogni presenza rende speciale questa giornata.</h2>
            <p className={classes.bodyCopy}>Consulta gli invitati e monitora le conferme di partecipazione.</p>
            <Link href="/guestList" className={classes.button}>Visualizza gli invitati</Link>
          </>
        ) : (
          <>
            <p className={classes.eyebrow}>{home.rsvp.eyebrow}</p>
            <h2 id="rsvp-title">{home.rsvp.title}</h2>
            <p className={classes.bodyCopy}>{home.rsvp.introduction} <strong>{rsvp.deadlineLabel}</strong>.</p>
            {invitation ? (
              <Link href={invitation.href} prefetch={false} className={classes.button}>
                Conferma la partecipazione
              </Link>
            ) : (
              <>
                <a href="#giornata" className={classes.button}>{home.rsvp.action}</a>
                <small>{home.rsvp.hint}</small>
              </>
            )}
          </>
        )}
      </section>

      <section className={classes.faq} id="faq" aria-labelledby="faq-title">
        <p className={classes.eyebrow}>Qualche informazione</p>
        <h2 id="faq-title">Domande frequenti</h2>
        <div className={classes.faqList}>
          {home.faqs.map(([question, answer]) => (
            <details key={question}>
              <summary>{question}<span aria-hidden="true" /></summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
      </section>

      <div className={classes.signoff}>
        <span>{home.footer.signoff}</span>
        <strong>{couple.fullName}</strong>
        <a className={classes.textLink} href="#inizio">{home.footer.backToTop}</a>
      </div>
    </div>
  );
}
