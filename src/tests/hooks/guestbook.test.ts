import {
  deleteGuestMessage,
  updateGuestMessage,
} from "@spiel-wedding/features/GuestBook/actions";
import { addMessageToGuestBook, getGuestMessages } from "@spiel-wedding/hooks/guestbook";
import { GuestMessage } from "@spiel-wedding/types/Guest";
import * as client from "@spiel-wedding/database/client";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { provisionLocalAdmin } from "../mockData/localAdmin";

describe("Guest Book", () => {
  let fixture: Awaited<ReturnType<typeof provisionLocalAdmin>>;
  const ids = new Set<string>();
  const message: Omit<GuestMessage, "id"> = {
    email: "guestbook-fixture@example.test",
    isVisible: true,
    message: "Message",
    name: "Test Name",
  };
  beforeAll(async () => {
    fixture = await provisionLocalAdmin();
  });
  afterAll(async () => {
    if (fixture) {
      if (ids.size) await fixture.admin.from("guestbook").delete().in("id", Array.from(ids));
      await fixture.dispose();
    }
    vi.restoreAllMocks();
  });

  it("Gets all messages", async () => {
    const seeded = await fixture.admin.from("guestbook").insert(message).select("id").single();
    expect(seeded.error).toBeNull();
    ids.add(seeded.data!.id);
    vi.spyOn(client, "createClient").mockReturnValue(fixture.anonymous);

    const received = (await getGuestMessages()).find(entry => entry.id === seeded.data!.id);
    expect(received).toMatchObject({ name: message.name, message: message.message });
    expect(received).not.toHaveProperty("email");
  });

  it("Creates, updates, and deletes guest message", async () => {
    vi.spyOn(client, "createClient").mockReturnValue(fixture.admin);
    const newMessage = await addMessageToGuestBook(message);

    expect(newMessage !== null).toBeTruthy();
    ids.add(newMessage.id);
    expect(newMessage.name).toBe(message.name);
    expect(newMessage.email).toBe(message.email);
    expect(newMessage.isVisible).toBeTruthy();

    const updatedMessage = await updateGuestMessage(newMessage.id, "Updated Message");

    expect(updatedMessage !== null).toBeTruthy();
    expect(updatedMessage).toHaveLength(1);
    expect(updatedMessage[0].name).toBe(message.name);
    expect(updatedMessage[0].email).toBe(message.email);
    expect(updatedMessage[0].message).toBe("Updated Message");
    expect(updatedMessage[0].isVisible).toBeTruthy();

    const removedMessage = await deleteGuestMessage(updatedMessage[0].id);

    expect(removedMessage).toMatchObject({ id: newMessage.id, isVisible: false });
  });
});
