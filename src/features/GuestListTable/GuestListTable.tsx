"use client";

import {
  ActionIcon,
  Box,
  Button,
  Center,
  Chip,
  Divider,
  Flex,
  Group as MGroup,
  Modal,
  Table,
  TableTbody,
  TableTh,
  TableTr,
  Text,
  TextInput,
  UnstyledButton,
  rem,
} from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { SectionTitle } from "@spiel-wedding/components/common";
import EditGuest from "@spiel-wedding/components/guestList/EditGuest";
import FilterSelection from "@spiel-wedding/components/guestList/filters/FilterSelection";
import TableRows from "@spiel-wedding/features/GuestListTable/components/TableRows";
import {
  RsvpFilter,
  filterGroups,
  sortGroups,
} from "@spiel-wedding/features/GuestListTable/tableUtils";
import { getEvents } from "@spiel-wedding/hooks/events";
import { GROUP_SWR_KEY, getGroups } from "@spiel-wedding/hooks/guests";
import { Group, RsvpResponse } from "@spiel-wedding/types/Guest";
import { IconChevronDown, IconChevronUp, IconSearch, IconX } from "@tabler/icons-react";
import { ChangeEvent, useCallback, useEffect, useState } from "react";
import useSWR from "swr";
import AddGroupForm from "../AddGroupForm/AddGroupForm";
import DownloadGuestList from "./components/DownloadGuestList";
import RsvpGraph from "./components/RsvpGraph";
import classes from "./styles.module.css";
import { TokenStatus } from "./components/RsvpTokenControl";

interface ThProps {
  children: React.ReactNode;
  onSort(): void;
}

const GuestListTable = (): React.JSX.Element => {
  const { data: groups } = useSWR(GROUP_SWR_KEY, getGroups, { fallbackData: [] });
  const { data: events } = useSWR("events", getEvents, { fallbackData: [] });

  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState<string[]>([]);
  const [opened, { open, close }] = useDisclosure(false);
  const [selectedGroup, setSelectedGroup] = useState<Group>();
  const [reverseSortDirection, setReverseSortDirection] = useState(false);
  const [eventRsvpFilters, setEventRsvpFilters] = useState<RsvpFilter>();
  const [tokenStatuses, setTokenStatuses] = useState<Record<string, TokenStatus>>({});

  const refreshTokenStatuses = useCallback(async () => {
    try {
      const response = await fetch("/api/admin/rsvp-token", { cache: "no-store" });
      if (!response.ok) return;
      const result = await response.json();
      const statuses = (result.statuses as TokenStatus[]).reduce<Record<string, TokenStatus>>(
        (map, status) => { map[status.group_id] = status; return map; },
        {}
      );
      setTokenStatuses(statuses);
    } catch {
      // Admin token controls remain unavailable if status cannot be loaded.
    }
  }, []);

  useEffect(() => { void refreshTokenStatuses(); }, [refreshTokenStatuses]);

  useEffect(() => {
    if (eventRsvpFilters) {
      return;
    }

    const newFilters: RsvpFilter = {};

    events.forEach((event) => {
      newFilters[event.event_id] = [];
    });

    setEventRsvpFilters(newFilters);
  }, [events]);

  const filteredGroups = filterGroups(
    sortGroups(groups, reverseSortDirection),
    search,
    filters,
    eventRsvpFilters
  );

  const handleSearchChange = (event: ChangeEvent<HTMLInputElement>): void => {
    const { value } = event.currentTarget;
    setSearch(value);
  };

  const openModal = (group: Group): void => {
    setSelectedGroup(group);
    open();
  };

  const updateSortedGroups = () => {
    const reversed = !reverseSortDirection;
    setReverseSortDirection(reversed);
  };

  const Th = ({ children, onSort }: ThProps) => {
    const Icon = reverseSortDirection ? IconChevronUp : IconChevronDown;

    return (
      <Table.Th>
        <UnstyledButton onClick={onSort} className={classes.control}>
          <MGroup justify="space-between">
            <Text fw={500} fz="sm">
              {children}
            </Text>
            <Center className={classes.icon}>
              <Icon style={{ width: rem(16), height: rem(16) }} stroke={1.5} />
            </Center>
          </MGroup>
        </UnstyledButton>
      </Table.Th>
    );
  };

  const isEventFilterEmpty = () => {
    return Object.values(eventRsvpFilters ?? {}).every((filter) => filter.length === 0);
  };

  return (
    <>
      <SectionTitle title="All Guests" hideFlowers />

      <RsvpGraph groups={groups} events={events} />

      <MGroup justify="end" mx="xl" mb="md">
        <AddGroupForm events={events} />
        <DownloadGuestList groups={filteredGroups} />
      </MGroup>

      <MGroup>
        <TextInput
          placeholder="Search by any field"
          w={{ base: "100%", md: "50%" }}
          value={search}
          onChange={handleSearchChange}
          leftSection={<IconSearch size="0.9rem" stroke={1.5} />}
          rightSection={
            search.length > 0 && (
              <ActionIcon onClick={() => setSearch("")} variant="subtle">
                <IconX />
              </ActionIcon>
            )
          }
        />
        <FilterSelection
          groups={groups}
          events={events}
          filters={filters}
          setFilters={setFilters}
        />
      </MGroup>

      <Divider my="md" />

      <MGroup justify="space-between">
        <span>
          Showing{" "}
          <b>
            {
              filteredGroups
                .flatMap((group) => group.guests)
                .filter((guest) =>
                  isEventFilterEmpty()
                    ? true
                    : Object.entries(eventRsvpFilters ?? {}).some(([key, filters]) =>
                        filters.includes(guest.responseMap?.[key]?.rsvp)
                      )
                ).length
            }
          </b>{" "}
          of <b>{groups.flatMap((group) => group.guests).length}</b> Guests
        </span>

        <Button
          variant="outline"
          size="sm"
          radius="xl"
          display={isEventFilterEmpty() ? "none" : ""}
          leftSection={<IconX stroke={1.5} />}
          onClick={() => setEventRsvpFilters(undefined)}
        >
          Clear
        </Button>
      </MGroup>

      <MGroup mt="lg">
        {events.map((event, index) => {
          const handleChange = (responses: string | string[]) => {
            const updatedFilter = Array.isArray(responses) ? responses : [responses];

            setEventRsvpFilters((current) => ({
              ...current,
              [event.event_id]: updatedFilter as RsvpResponse[],
            }));
          };

          return (
            <Box key={`event-${event.event_id}-rsvpFilters`} maw="100%" miw={0}>
              <Text ta="center">{event.title}</Text>
              <Chip.Group
                multiple
                value={eventRsvpFilters?.[event.event_id] ?? []}
                onChange={handleChange}
              >
                <Flex gap="xs" pb="md" wrap="wrap" justify="center">
                  <Chip
                    key={`event-${event.event_id}.accepted`}
                    size="sm"
                    value={RsvpResponse.ACCEPTED}
                  >
                    ✅ Accepted
                  </Chip>
                  <Chip
                    key={`event-${event.event_id}.declined`}
                    size="sm"
                    value={RsvpResponse.DECLINED}
                  >
                    ❌ Declined
                  </Chip>
                  <Chip
                    key={`event-${event.event_id}.noResponse`}
                    size="sm"
                    value={RsvpResponse.NO_RESPONSE}
                  >
                    🤷 No Response
                  </Chip>

                  {index !== events.length - 1 && <Divider orientation="vertical" visibleFrom="sm" />}
                </Flex>
              </Chip.Group>
            </Box>
          );
        })}
      </MGroup>

      <Table.ScrollContainer minWidth={700}><Table highlightOnHover>
        <Table.Thead bg="sage-green" c="white">
          <TableTr>
            <Th onSort={updateSortedGroups}>Name</Th>
            <TableTh>Email</TableTh>
            <TableTh>Mailing Address</TableTh>
            <TableTh>Dietary Restrictions</TableTh>
            <>
              {events.map((event) => (
                <TableTh key={`${event.event_id}_table_header`}>
                  {event.title} {event.emoji}
                </TableTh>
              ))}
            </>

            <TableTh />
          </TableTr>
        </Table.Thead>
        <TableTbody>
          <TableRows
            groups={filteredGroups}
            events={events}
            openModal={openModal}
            tokenStatuses={tokenStatuses}
            refreshTokenStatuses={refreshTokenStatuses}
          />
        </TableTbody>
      </Table></Table.ScrollContainer>
      <Modal opened={opened} onClose={close} title="Edit Guest" size="lg">
        {selectedGroup && (
          <EditGuest
            group={selectedGroup}
            close={() => {
              close();
              setSelectedGroup(undefined);
            }}
            events={events ?? []}
          />
        )}
      </Modal>
    </>
  );
};

export default GuestListTable;
