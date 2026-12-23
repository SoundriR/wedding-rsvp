import "server-only";

import type { WeddingGift } from "@spiel-wedding/util/invitation";
import { ibanFormats } from "./iban-formats.server";

const demoIban = "IT00X0000000000000000000000";

function isValidIban(iban: string) {
  const checkDigits = Number(iban.slice(2, 4));
  if (!/^[A-Z]{2}[0-9]{2}[A-Z0-9]{1,30}$/.test(iban) ||
      checkDigits < 2 || checkDigits > 98 ||
      !ibanFormats[iban.slice(0, 2)]?.test(iban.slice(4))) return false;

  // ISO 13616: move the prefix to the end and reduce the numeric representation mod 97.
  let remainder = 0;
  for (const character of iban.slice(4) + iban.slice(0, 4)) {
    const code = character.charCodeAt(0);
    remainder = code >= 65
      ? (remainder * 100 + code - 55) % 97
      : (remainder * 10 + code - 48) % 97;
  }
  return remainder === 1;
}

export function getWeddingGift(): WeddingGift | undefined {
  if (process.env.WEDDING_GIFT_ENABLED !== "true") return;
  const accountHolder = process.env.WEDDING_GIFT_ACCOUNT_HOLDER?.trim();
  const rawIban = process.env.WEDDING_GIFT_IBAN?.replace(/\s/g, "");
  if (!accountHolder || !rawIban || !/^[a-zA-Z0-9]+$/.test(rawIban)) return;

  const iban = rawIban.toUpperCase();
  const demo = iban === demoIban;
  const local = !process.env.VERCEL && !process.env.VERCEL_ENV && !process.env.APP_ORIGIN;
  if (demo ? !local : !isValidIban(iban)) return;
  return { iban, accountHolder, demo };
}
