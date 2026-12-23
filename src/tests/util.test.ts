import { RsvpResponse } from "@spiel-wedding/types/Guest";
import { createNewResponse } from "@spiel-wedding/util";
import { getPlaceholderImage } from "@spiel-wedding/util/generateBlurPlaceholder";
import sharp from "sharp";
import { expect, test, vi } from "vitest";

test("Create new event response", () => {
  const newEventResponse = createNewResponse("guest-id-1", "event-id-1");

  expect(newEventResponse.guestId).toBe("guest-id-1");
  expect(newEventResponse.eventId).toBe("event-id-1");
  expect(newEventResponse.rsvp).toBe(RsvpResponse.NO_RESPONSE);
});

test("Create placeholder image", async () => {
  const image = await sharp({ create: { width: 48, height: 48, channels: 3, background: "green" } }).png().toBuffer();
  const fetchImage = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(Uint8Array.from(image)));
  try {
    const result = await getPlaceholderImage({
      gallery_id: "synthetic", imagePath: "synthetic.png", caption: "", isVisible: true,
    });
    expect(fetchImage).toHaveBeenCalledWith(expect.stringContaining("/gallery/synthetic.png"));
    expect(result.blurDataUrl).toMatch(/^data:image\/png;base64,/);
    const thumbnail = Buffer.from(result.blurDataUrl!.split(",")[1], "base64");
    expect((await sharp(thumbnail).metadata()).width).toBe(20);
  } finally {
    fetchImage.mockRestore();
  }
});
