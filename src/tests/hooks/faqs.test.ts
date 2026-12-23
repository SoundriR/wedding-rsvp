import { getFAQs } from "@spiel-wedding/hooks/faq";
import * as client from "@spiel-wedding/database/client";
import { describe, expect, test, vi } from "vitest";
import { provisionLocalAdmin } from "../mockData/localAdmin";

describe("FAQs", () => {
  test("Get FAQs", async () => {
    const fixture = await provisionLocalAdmin();
    const { data, error } = await fixture.admin.from("faq")
      .insert({ question: "Domanda sintetica", answer: "Risposta sintetica", position: 1000 })
      .select("faq_id").single();
    try {
      expect(error).toBeNull();
      vi.spyOn(client, "createClient").mockReturnValue(fixture.anonymous);
      expect(await getFAQs()).toEqual(expect.arrayContaining([
        expect.objectContaining({ faq_id: data!.faq_id, answer: "Risposta sintetica" }),
      ]));
    } finally {
      if (data) await fixture.admin.from("faq").delete().eq("faq_id", data.faq_id);
      await fixture.dispose();
      vi.restoreAllMocks();
    }
  });
});
