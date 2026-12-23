export const RSVP_TOKEN_PATTERN = /^[a-f0-9]{64}$/i;
// HTTP is confined to the existing local demo and its LAN QR launcher.
export function invitationUrl(origin: string, token: string) {
  return origin + (origin.startsWith("https://") ? "/invite/access#" : "/invite/") + token;
}
export type Person = {id:string; name:string; self:boolean; status:"Accepted"|"Declined"|"No Response"; note:string|null; open:boolean; revision:number};
export type WeddingGift = { iban: string; accountHolder: string; demo: boolean };
export type Invitation = {overnight_stay:boolean; firstName:string; greeting:string; people:Person[]; weddingGift?:WeddingGift};

export function isPersonallyConfirmed(person: Person) {
  return person.self === true && person.status === "Accepted";
}

export function guestGreeting(firstName?:string|null, greeting="Ciao"){
 return [greeting||"Ciao",firstName].filter(Boolean).join(" ")+",";
}
