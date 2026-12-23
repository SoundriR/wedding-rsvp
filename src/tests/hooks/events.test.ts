import {
  bulkUpsertEventResponse,
  deleteEventResponse,
  getEvents,
} from "@spiel-wedding/hooks/events";
import { createGroup, deleteGroup, getGroupById } from "@spiel-wedding/hooks/guests";
import { EventResponse, RsvpResponse } from "@spiel-wedding/types/Guest";
import { createNewResponse } from "@spiel-wedding/util";
import { afterAll, beforeAll, describe, expect, test, vi } from "vitest";
import * as client from "@spiel-wedding/database/client";
import { mockGroups } from "../mockData/mockGroups";
import { provisionLocalAdmin } from "../mockData/localAdmin";

describe("Events", () => {
  let fixture: Awaited<ReturnType<typeof provisionLocalAdmin>>;
  let groupId: string | undefined;
  let eventId: string | undefined;
  beforeAll(async () => {
    fixture = await provisionLocalAdmin();
  });
  afterAll(async () => {
    if (fixture) {
      if (groupId) await fixture.admin.from("group").delete().eq("group_id", groupId);
      if (eventId) await fixture.admin.from("event").delete().eq("event_id", eventId);
      await fixture.dispose();
    }
    vi.restoreAllMocks();
  });

  test("Get events", async () => {
    vi.spyOn(client, "createClient").mockReturnValue(fixture.anonymous);
    expect(await getEvents()).toEqual(expect.arrayContaining([expect.objectContaining({ title: "Matrimonio" })]));
  });

  test("Update and remove event response", async () => {
    vi.spyOn(client, "createClient").mockReturnValue(fixture.admin);
    const event = await fixture.admin.from("event").insert({ title: "Vitest evento", auto_invite: false })
      .select("event_id").single();
    expect(event.error).toBeNull();
    eventId = event.data!.event_id;
    const newGroup = await createGroup(mockGroups[0], []);
    groupId = newGroup?.group_id;

    expect(newGroup).toBeDefined();
    const group = await getGroupById(newGroup?.group_id ?? "");

    expect(group).toBeDefined();

    if (group) {
      // Create new response for guest
      const newEventResponse = createNewResponse(
        group.guests[0].guest_id,
        eventId
      );

      const result = await bulkUpsertEventResponse([newEventResponse]);

      expect(result?.[0]?.rsvp).toBe(RsvpResponse.NO_RESPONSE);

      // Change response to declined
      const modifiedResponse: EventResponse = {
        ...newEventResponse,
        rsvp: RsvpResponse.DECLINED,
      };

      const modifiedResult = await bulkUpsertEventResponse([modifiedResponse]);

      expect(modifiedResult !== null).toBeTruthy();
      expect(modifiedResult?.[0].rsvp).toBe(RsvpResponse.DECLINED);

      // Remove the response and delete group
      const deletedResponse = await deleteEventResponse(modifiedResponse.response_id);

      expect(deletedResponse !== null).toBeTruthy();
      expect(deletedResponse?.response_id).toBe(modifiedResponse.response_id);

      await deleteGroup(group.group_id);
      groupId = undefined;
    }
  });
});
