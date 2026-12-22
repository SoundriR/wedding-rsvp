import { it, expect, vi } from "vitest";
import { weddingContent } from "../config/wedding-content";
import { calendarFile, googleCalendar } from "../util/calendar";
import { Guest, hasDietaryNote } from "../util/weddingGuests";

it("un evento pubblico, dalla cerimonia a mezzanotte italiana", () => {
  const file = calendarFile();
  expect(file.match(/BEGIN:VEVENT/g)).toHaveLength(1);
  expect(file).toContain("DTSTART:20270602T140000Z\r\nDTEND:20270602T220000Z");
  expect(file).toContain("SUMMARY:Matrimonio di Roberto & Sara");
  expect(file).toContain("LOCATION:Tenuta La Quassa – Ingresso da Via Milano\\, Ispra (VA)");
  expect(file).toContain("GEO:45.804404;8.609368");
  expect(file).toContain("UID:14eb517c-a75f-4702-9123-71a32e10d7ac");
  expect(file.replace(/\r\n/g, "")).not.toMatch(/[\r\n]/);
  for (const line of file.split("\r\n")) expect(Buffer.byteLength(line)).toBeLessThanOrEqual(75);
  const params = new URL(googleCalendar()).searchParams;
  expect(params.get("location")).toBe("Tenuta La Quassa – Ingresso da Via Milano, Ispra (VA)");
  expect(params.get("details")).toContain("all’ingresso di Via Milano.");
  expect(file + params.get("details")).not.toMatch(/cipressi/i);
  expect(weddingContent.venue.entrance.directions).toBe("https://www.google.com/maps/dir/?api=1&destination=45.804404%2C8.609368&travelmode=driving");
  expect(params.get("dates")).toBe("20270602T140000Z/20270602T220000Z");
  for (const key of ["stz","etz"]) expect(params.get(key)).toBe("Europe/Rome");
  expect(params.get("action")).toBe("TEMPLATE");
  expect(file + googleCalendar()).not.toMatch(/invite|rsvp|token|attendee|organizer|broccoli|Cadorna/i);
});

it.each([
  ["", "192.168.1.5:3000", "http://192.168.1.5:3000"],
  ["", "untrusted.example", "http://127.0.0.1:3000"],
  ["https://wedding.example", "localhost:3000", "https://wedding.example"],
])("indicazioni con origine %s e host %s", (configured,host,origin)=>{
  vi.stubEnv("CANONICAL_ORIGIN",configured);
  try {
    const url = origin + "/indicazioni";
    expect(calendarFile(host).replace(/\r\n /g,"")).toContain(url);
    expect(new URL(googleCalendar(host)).searchParams.get("details")).toContain(url);
  } finally { vi.unstubAllEnvs(); }
});

it("solo presenti attivi con nota significativa", () => {
  const guest = {is_active:true, status:"Accepted", notes:"Broccoli"} as Guest;
  expect([guest, {...guest,is_active:false}, {...guest,notes:"  "}, {...guest,notes:""},
    {...guest,status:"Declined"}, {...guest,status:"No Response"}].filter(hasDietaryNote)).toEqual([guest]);
});
