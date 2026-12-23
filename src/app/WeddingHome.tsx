import Attendance from "./Attendance";
import Programme from "./Programme";
import {Invitation,guestGreeting} from "@spiel-wedding/util/invitation";
import WeddingCountdown from "./WeddingCountdown";
import classes from "./home.module.css";
import { weddingContent } from "@spiel-wedding/config/wedding-content";

type Props={invitation?:Invitation; invalid?:boolean; credential?:string};

export default function WeddingHome({ invalid, invitation, credential }: Props) {
  const { couple, date, home, assets } = weddingContent;
  const greeting = invalid ? "" : guestGreeting(invitation?.greeting);
  const flowerStyle = {
    "--home-flower-left": `url("${assets.heroLeftFlower}")`,
    "--home-flower-right": `url("${assets.heroRightFlower}")`,
  } as React.CSSProperties;

  return (
    <div className={classes.page} style={flowerStyle}>
      <section className={classes.hero} id="inizio" aria-labelledby="hero-title">
        <div className={classes.heroContent}>
          {invalid&&<p role="status">Link non disponibile. Chiedi agli sposi un nuovo invito.</p>}
          {greeting && <p className={classes.greeting} data-invitation-greeting>{greeting}</p>}
          <p className={classes.eyebrow}>{invitation?home.hero.eyebrow.replace(" VI "," TI "):home.hero.eyebrow}</p>
          <h1 id="hero-title">
            {couple.names[0]} <em>&amp;</em> {couple.names[1]}
          </h1>
          <time className={classes.heroDate} dateTime={date.iso}>{date.label}</time>
          <div className={classes.heroActions}><a className={classes.textLink} href="#giornata">{home.hero.dayLink} ↓</a></div>
        </div>
      </section>

      <section className={classes.intro} aria-labelledby="intro-title">
        <p className={classes.eyebrow}>{home.intro.eyebrow}</p>
        <h2 id="intro-title">{home.intro.title}</h2>
        <p className={classes.bodyCopy}>{home.intro.description}</p>
        <p className={classes.eyebrow} style={{marginTop:32}}>Al nostro sì mancano…</p>
        <WeddingCountdown />
      </section>

      <Programme>
        {invitation?.overnight_stay === true && (
          <section className={classes.overnight} aria-labelledby="overnight-title">
            <svg aria-hidden="true" width="56" height="44" viewBox="0 0 56 44" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinejoin="round">
              <path d="M29 5a17 17 0 1 0 14 25A19 19 0 0 1 29 5Z"/>
              <path d="M39 5q0 8 6 8-6 0-6 8 0-8-6-8 6 0 6-8Z"/>
              <circle cx="49" cy="23" r="1" fill="currentColor" stroke="none"/>
            </svg>
            <p className={classes.eyebrow}>{home.overnight.eyebrow}</p>
            <h2 id="overnight-title">{home.overnight.title}</h2>
            <p className={classes.bodyCopy}>{home.overnight.welcome}</p>
            <p className={classes.bodyCopy}>{home.overnight.gift}</p>
            <p className={classes.night}>{home.overnight.night}</p>
            <p className={classes.dedication}>{home.overnight.closing}</p>
          </section>
        )}
      </Programme>
      {invitation && <Attendance
        key={invitation.people.find(person => person.self)?.id}
        initial={invitation.people} firstName={invitation.firstName}
        credential={credential} initialGift={invitation.weddingGift}
      />}

      <section className={classes.faq} id="faq" aria-labelledby="faq-title">
        <p className={classes.eyebrow}>Qualche informazione</p>
        <h2 id="faq-title">Domande frequenti</h2>
        <div className={classes.faqList}>
          {home.faqs.filter((_,i)=>invitation||i===0).map(([question, answer]) => (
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
