import Attendance from "./Attendance";
import Programme from "./Programme";
import {Invitation,guestGreeting} from "@spiel-wedding/util/invitation";
import WeddingCountdown from "./WeddingCountdown";
import classes from "./home.module.css";
import { weddingContent } from "@spiel-wedding/config/wedding-content";

type Props={invitation?:Invitation; invalid?:boolean};

export default function WeddingHome({ invalid, invitation }: Props) {
  const { couple, date, home, assets } = weddingContent;
  const flowerStyle = {
    "--home-flower-left": `url("${assets.heroLeftFlower}")`,
    "--home-flower-right": `url("${assets.heroRightFlower}")`,
  } as React.CSSProperties;

  return (
    <div className={classes.page} style={flowerStyle}>
      <section className={classes.hero} id="inizio" aria-labelledby="hero-title">
        <div className={classes.heroContent}>
          {invalid&&<p role="status">Link non disponibile. Chiedi agli sposi un nuovo invito.</p>}
          {invitation&&<p className={classes.greeting}>{guestGreeting(invitation.firstName,invitation.greeting)}</p>}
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

      <Programme/>
      {invitation&&<section className={classes.rsvp} id="rsvp">
        <h2>{home.rsvp.title}</h2>
        <Attendance initial={invitation.people}/>
      </section>}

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
