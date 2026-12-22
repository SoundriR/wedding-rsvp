import { MantineProvider } from "@mantine/core";
import { act } from "react";
import { createRoot, Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import GuestManagement from "../features/GuestListTable/GuestManagement";

const guest = {
  firstName: "Anna",
  lastName: "Demo",
  group: "Prova",
  guest_id: "a",
  status: "Accepted",
  is_active: true,
  review: true,
  notes: "Veg",
  overnight_stay: true,
};
const request = vi.fn();
let root: Root;
let host: HTMLElement;
describe.each(["https://wedding.example", ""])("dashboard origin %s", (configured) => {
  beforeEach(async () => {
    vi.stubEnv("CANONICAL_ORIGIN", configured);
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    vi.stubGlobal("matchMedia", () => ({
      matches: false,
      addEventListener() {},
      removeEventListener() {},
    }));
    vi.stubGlobal(
      "fetch",
      request.mockReset().mockResolvedValue({
        ok: true,
        json: async () => ({
          guests: [
            guest,
            {
              ...guest,
              guest_id: "b",
              firstName: "Leo",
              overnight_stay: false,
              review: false,
              status: "Declined",
            },
            { ...guest, guest_id: "c", firstName: "Eva", is_active: false },
          ],
          links: [{ guest_id: "a", token: "demo" }],
        }),
      }),
    );
    host = document.createElement("main");
    host.innerHTML = '<div id="guest-menu"></div><section></section>';
    document.body.append(host);
    root = createRoot(host.querySelector("section")!);
    await act(async () =>
      root.render(
        <MantineProvider>
          <GuestManagement logout={vi.fn()} />
        </MantineProvider>,
      ),
    );
  });
  afterEach(() => {
    act(() => root.unmount());
    host.remove();
    Reflect.deleteProperty(navigator, "clipboard");
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });
  function button(label: string) {
    return Array.from(host.querySelectorAll("button")).find((b) =>
      b.textContent?.includes(label),
    )!;
  }
  it("indicates the stay only on assigned rows", () => {
    expect(host.querySelectorAll('[aria-label="Pernottamento in tenuta"]')).toHaveLength(1);
    expect(button("Anna").querySelector("svg")).not.toBeNull();
    expect(button("Leo").querySelector("svg")).toBeNull();
  });
  it("combines review and RSVP while keeping global counts", () => {
    expect(host.textContent).not.toContain("Eva");
    act(() => button("Assenti").click());
    expect(button("Assenti").getAttribute("aria-pressed")).toBe("true");
    act(() => button("da verificare").click());
    expect(host.textContent).toContain("Nessun risultato");
    expect(button("Presenti").textContent).toContain("1");
    act(() => button("Assenti").click());
    expect(host.textContent).toContain("Anna");
    expect(host.textContent).not.toContain("Leo");
  });
  it("copies an existing link even for a flagged guest without opening details", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });
    await act(async () => button("Copia link").click());
    expect(writeText).toHaveBeenCalledWith(
      configured ? configured + "/invite/access#demo" : location.origin + "/invite/demo",
    );
    expect(request).toHaveBeenCalledTimes(1);
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    expect(host.textContent).toContain("Link copiato");
  });
});

import { copyInvite } from "../features/GuestListTable/copyInvite";
describe("clipboard availability", () => {
  const legacy = vi.fn();
  beforeEach(() => {
    vi.stubGlobal("isSecureContext", false);
    vi.stubGlobal("scrollTo", vi.fn());
    Object.defineProperty(document, "execCommand", {
      configurable: true,
      value: legacy.mockReset(),
    });
  });
  afterEach(() => {
    Reflect.deleteProperty(document, "execCommand");
    Reflect.deleteProperty(navigator, "clipboard");
    vi.unstubAllGlobals();
  });
  it.each([true, false])("cleans up the HTTP fallback (%s)", async (success) => {
    legacy.mockReturnValue(success);
    const reason = await copyInvite("demo");
    expect(legacy).toHaveBeenCalledWith("copy");
    expect(!reason).toBe(success);
    expect(document.querySelector("textarea")).toBeNull();
  });
  it("respects clipboard denial", async () => {
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: {
        writeText: vi.fn().mockRejectedValue(new DOMException("", "NotAllowedError")),
      },
    });
    expect(await copyInvite("demo")).toContain("autorizzato");
    expect(legacy).not.toHaveBeenCalled();
  });
});
