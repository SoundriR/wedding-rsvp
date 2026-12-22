import { weddingContent } from "../../config/wedding-content";

export function GET() {
  return Response.redirect(weddingContent.venue.entrance.directions, 307);
}
