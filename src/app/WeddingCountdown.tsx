"use client";

import { useEffect, useState } from "react";
import classes from "./home.module.css";
import { weddingContent } from "@spiel-wedding/config/wedding-content";

const WEDDING_DATE = new Date(weddingContent.date.iso).getTime();
type Countdown = { days: number; hours: number; minutes: number };

function calculateCountdown(): Countdown | null {
  const difference = WEDDING_DATE - Date.now();
  if (difference <= 0) return null;
  return {
    days: Math.floor(difference / 86_400_000),
    hours: Math.floor((difference / 3_600_000) % 24),
    minutes: Math.floor((difference / 60_000) % 60),
  };
}

export default function WeddingCountdown() {
  const [countdown, setCountdown] = useState<Countdown | null | undefined>(undefined);
  useEffect(() => {
    const update = () => setCountdown(calculateCountdown());
    update();
    const timer = window.setInterval(update, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  if (countdown === undefined) return <p className={classes.countdownPassed} role="status">Il conto alla rovescia si aggiorna tra un momento.</p>;
  if (countdown === null) return <p className={classes.countdownPassed}>Il nostro giorno è arrivato. Grazie di essere qui!</p>;
  return (
    <div className={classes.countdown} aria-label="Tempo che manca al matrimonio">
      {([[countdown.days, "giorni"], [countdown.hours, "ore"], [countdown.minutes, "minuti"]] as const).map(([value, unit]) => (
        <div className={classes.countdownUnit} key={unit}><strong>{String(value).padStart(2, "0")}</strong><span>{unit}</span></div>
      ))}
    </div>
  );
}
