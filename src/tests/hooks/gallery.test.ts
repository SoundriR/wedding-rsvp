import { getPhotoGallery } from "@spiel-wedding/hooks/gallery";
import * as client from "@spiel-wedding/database/client";
import { describe, expect, it, vi } from "vitest";
import { provisionLocalAdmin } from "../mockData/localAdmin";

describe("Gallery", () => {
  it("Gets all visible images", async () => {
    const fixture = await provisionLocalAdmin();
    const { data, error } = await fixture.admin.from("gallery").insert([
      { imagePath: "vitest-visible.png", isVisible: true },
      { imagePath: "vitest-hidden.png", isVisible: false },
    ]).select();
    try {
      expect(error).toBeNull();
      vi.spyOn(client, "createClient").mockReturnValue(fixture.anonymous);
      const ids = (await getPhotoGallery()).map(photo => photo.gallery_id);
      expect(ids).toContain(data![0].gallery_id);
      expect(ids).not.toContain(data![1].gallery_id);
    } finally {
      if (data) await fixture.admin.from("gallery").delete().in("gallery_id", data.map(photo => photo.gallery_id));
      await fixture.dispose();
      vi.restoreAllMocks();
    }
  });
});
