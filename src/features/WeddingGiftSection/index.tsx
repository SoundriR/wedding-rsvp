"use client";

import { useEffect, useId, useState } from "react";
import { weddingContent } from "@spiel-wedding/config/wedding-content";
import type { WeddingGift } from "@spiel-wedding/util/invitation";
import { copyInvite } from "../GuestListTable/copyInvite";
import classes from "./weddingGift.module.css";

const content = weddingContent.home.weddingGift;

function BankDetails({ gift }: { gift: WeddingGift }) {
  const [copying, setCopying] = useState(false);
  const [feedback, setFeedback] = useState("");

  useEffect(() => {
    if (feedback !== content.copied) return;
    const timer = window.setTimeout(() => setFeedback(""), 2500);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  async function copyIban() {
    setCopying(true);
    setFeedback("");
    const error = await copyInvite(gift.iban);
    setFeedback(error ? `${error} ${content.copyError}` : content.copied);
    setCopying(false);
  }

  return (
    <dl className={classes.details}>
        <div>
          <dt>{content.accountHolder}</dt>
          <dd>{gift.accountHolder}</dd>
        </div>
        <div>
          <dt>{content.iban}</dt>
          <dd className={classes.iban}>
            {gift.iban.match(/.{1,4}/g)?.join(" ")}
          </dd>
          {gift.demo && <dd className={classes.demo}>{content.demo}</dd>}
          <dd>
            <button type="button" className={classes.button} disabled={copying} onClick={copyIban}>
              <span aria-live="polite">{feedback === content.copied ? content.copied : content.copy}</span>
            </button>
            {feedback && feedback !== content.copied && <p role="status">{feedback}</p>}
          </dd>
        </div>
        <div>
          <dt>{content.reasonLabel}</dt>
          <dd>{content.reason}</dd>
        </div>
    </dl>
  );
}

export default function WeddingGiftSection({ gift }: { gift: WeddingGift }) {
  const titleId = useId();
  const panelId = useId();
  const [open, setOpen] = useState(false);

  return (
    <section id="wedding-gift" className={classes.gift} aria-labelledby={titleId}>
      <h2 id={titleId}>{content.title}</h2>
      <p>{content.presence}</p>
      <p>{content.dedication}</p>
      <p className={classes.signature}>{content.signature}</p>
      <button type="button" className={classes.button} aria-expanded={open} aria-controls={panelId}
        onClick={() => setOpen(previous => !previous)}>
        {open ? content.close : content.open}
      </button>
      <div id={panelId} className={classes.panel} hidden={!open}>
        {open && <BankDetails gift={gift} />}
      </div>
    </section>
  );
}
