export const RSVP_TOKEN_PATTERN = /^[a-f0-9]{64}$/i;

export function guestGreeting(firstName?: string | null) {
  const name = firstName?.trim();
  if (!name) return "Ti aspettiamo!";
  const salutation = name.toLocaleLowerCase("it").endsWith("a") ? "Cara" : "Caro";
  return `${salutation} ${name}`;
}
