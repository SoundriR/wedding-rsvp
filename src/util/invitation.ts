export const RSVP_TOKEN_PATTERN = /^[a-f0-9]{64}$/i;
export type Person = {id:string; name:string; self:boolean; status:"Accepted"|"Declined"|"No Response"; note:string|null; open:boolean; revision:number};
export type Invitation = {overnight_stay:boolean; firstName:string; greeting:string; people:Person[]};
export function guestGreeting(firstName?:string|null, greeting="Ciao"){
 return [greeting||"Ciao",firstName].filter(Boolean).join(" ")+",";
}
