import {
  createDefaultGroup,
  createGuest,
} from "@spiel-wedding/features/AddGroupForm/util";
import { getEvents } from "@spiel-wedding/hooks/events";
import {
  createGroup,
  deleteGroup,
  getGroupById,
  getGroups,
  updateGroup,
} from "@spiel-wedding/hooks/guests";
import { Event, Group, RsvpResponse } from "@spiel-wedding/types/Guest";
import { afterAll, beforeAll, describe, expect, test, vi } from "vitest";
import * as client from "@spiel-wedding/database/client";
import { provisionLocalAdmin } from "../mockData/localAdmin";
import { mockGroups } from "../mockData/mockGroups";
import { mockEvents } from "../mockData/mockEvents";

describe("Group Tests", () => {
  const events: Event[] = [];
  const groups: Group[] = [];
  let fixture: Awaited<ReturnType<typeof provisionLocalAdmin>>;
  const groupIds = new Set<string>();

  beforeAll(async () => {
    fixture = await provisionLocalAdmin();
    vi.spyOn(client, "createClient").mockReturnValue(fixture.admin);
    events.push(...(await getEvents()));
    const seeded = await createGroup(mockGroups[0], events);
    expect(seeded?.group_id).toBeTruthy();
    groupIds.add(seeded!.group_id);
    groups.push(...(await getGroups()).filter(group => groupIds.has(group.group_id)));
  });

  afterAll(async () => {
    if (fixture) {
      if (groupIds.size) await fixture.admin.from("group").delete().in("group_id", Array.from(groupIds));
      await fixture.dispose();
    }
    vi.restoreAllMocks();
  });

  test("Get all guests", async () => {
    expect(groups).toBeDefined();
    expect(groups.length).toBeGreaterThan(0);
  });

  test("Guests are formatted correctly", async () => {
    groups.forEach((group) => {
      group.guests.forEach((guest) => {
        expect(guest.firstName.endsWith(" ")).toBeFalsy();
        expect(guest.lastName.endsWith(" ")).toBeFalsy();
      });
    });
  });

  test("Create default group", () => {
    const group = createDefaultGroup(mockEvents);

    expect(group.guests).toHaveLength(1);
    expect(group.guests[0].event_responses.length).toBeGreaterThan(0);
  });

  test("Create new guest", () => {
    const guest = createGuest("group-id", mockEvents);

    expect(guest.event_responses).toBeDefined();
    expect(guest.event_responses?.length).toBeGreaterThan(0);
  });

  test("Create, Update, and Delete group", async () => {
    const newGroup = await createGroup(mockGroups[0], events);

    expect(newGroup).toBeDefined();
    expect(newGroup?.guests).toHaveLength(1);

    if (newGroup) {
      groupIds.add(newGroup.group_id);
      const current = await getGroupById(newGroup.group_id);
      expect(current?.guests[0].event_responses.length).toBeGreaterThan(0);
      const modifiedGroup: Group = {
        ...newGroup,
        guests: [
          {
            ...newGroup.guests[0],
            firstName: "Updated First Name",
            lastName: "Updated Last Name",
            event_responses: current!.guests[0].event_responses,
          },
        ],
      };

      const updatedGroup = await updateGroup(modifiedGroup, newGroup);

      expect(updatedGroup).toBeDefined();
      expect(updatedGroup?.guests?.length).toBe(1);
      expect(updatedGroup?.guests[0]?.firstName).toBe("Updated First Name");
      expect(updatedGroup?.guests[0]?.lastName).toBe("Updated Last Name");

      // Test event RSVP modification
      const group = await getGroupById(updatedGroup?.group_id ?? "");

      group?.guests.forEach((guest, index) => {
        const updatedGuest = { ...guest };
        updatedGuest.event_responses.forEach((response, index) => {
          updatedGuest.event_responses[index].rsvp = RsvpResponse.ACCEPTED;
        });

        group.guests[index] = { ...updatedGuest };
      });

      const result = await updateGroup(group as Group, modifiedGroup);
      expect(result).toBeDefined();

      const groupWithUpdatedResponses = await getGroupById(result?.group_id ?? "");
      expect(groupWithUpdatedResponses).toBeDefined();
      expect(groupWithUpdatedResponses?.guests.length).toBeGreaterThan(0);

      groupWithUpdatedResponses?.guests.forEach((guest) => {
        expect(guest.event_responses.length).toBeGreaterThan(0);

        guest.event_responses.forEach((response) => {
          expect(response.rsvp).toBe(RsvpResponse.ACCEPTED);
        });
      });

      const removedGroup = await deleteGroup(newGroup.group_id);
      expect(removedGroup).toBeDefined();
      groupIds.delete(newGroup.group_id);
    }
  });
});
