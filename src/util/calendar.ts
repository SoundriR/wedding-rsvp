import { weddingContent as wedding } from "../config/wedding-content";

const utc = (date: Date) => date.toISOString().slice(0, 19).replace(/[-:]/g, "") + "Z";
const start = new Date(wedding.date.iso);
const agenda = wedding.home.agenda;
const finish = agenda[agenda.length - 1][0].split("–")[1];
// Both times use the explicit summer offset of the wedding weekend.
const end = new Date(wedding.date.iso.replace(/T\d\d:\d\d/, "T" + finish));
if (end <= start) end.setUTCDate(end.getUTCDate() + 1);

const title = "Matrimonio di " + wedding.couple.fullName;
const { entrance } = wedding.venue;
const location = `${wedding.venue.name} – Ingresso da ${entrance.street}, ${entrance.town}`;
const zone = "Europe/Rome";

function description(host?: string | null) {
  const configured = process.env.CANONICAL_ORIGIN;
  // Only accept local test hosts on the project's loopback or LAN port.
  const local = host && /^(?:localhost|127\.0\.0\.1|(?:10\.\d{1,3}|192\.168|172\.(?:1[6-9]|2\d|3[01]))\.\d{1,3}\.\d{1,3}):3000$/.test(host)
    ? host : "127.0.0.1:3000";
  const origin = configured?.startsWith("https://") ? configured : "http://" + local;
  return `Per il matrimonio, vi aspettiamo all’ingresso di ${entrance.street}.\nIndicazioni per l’ingresso: ${origin}/indicazioni`;
}

export function googleCalendar(host?: string) {
  return "https://calendar.google.com/calendar/render?" + new URLSearchParams({
    action: "TEMPLATE", text: title, location, details: description(host),
    dates: utc(start) + "/" + utc(end), stz: zone, etz: zone,
  });
}

function escapeText(value: string) {
  return value.replace(/[\\,;]/g, "\\$&").replace(/\r\n?|\n/g, "\\n");
}

function fold(line: string) {
  let result = "";
  let size = 0;
  const encoder = new TextEncoder();
  for (const char of line) {
    const bytes = encoder.encode(char).length;
    if (size + bytes > 75) {
      result += "\r\n ";
      size = 1;
    }
    result += char;
    size += bytes;
  }
  return result;
}

export function calendarFile(host?: string | null) {
  return [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Roberto e Sara//Matrimonio//IT",
    "BEGIN:VEVENT", "UID:14eb517c-a75f-4702-9123-71a32e10d7ac",
    "DTSTAMP:" + utc(new Date()), "DTSTART:" + utc(start), "DTEND:" + utc(end),
    "SUMMARY:" + escapeText(title), "LOCATION:" + escapeText(location),
    `GEO:${entrance.latitude};${entrance.longitude}`,
    "DESCRIPTION:" + escapeText(description(host)), "END:VEVENT", "END:VCALENDAR", "",
  ].map(fold).join("\r\n");
}
