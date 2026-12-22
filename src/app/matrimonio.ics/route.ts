import { calendarFile } from "../../util/calendar";

export function GET(request: Request) {
  return new Response(calendarFile(request.headers.get("host")), {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'inline; filename="matrimonio-roberto-sara.ics"',
    },
  });
}
