"use client";

import { useEffect, useState } from "react";
import { Invitation, RSVP_TOKEN_PATTERN } from "@spiel-wedding/util/invitation";
import WeddingHome from "../../WeddingHome";

type Result = { invitation: Invitation; token: string } | "invalid" | "unavailable";

export default function PersonalInvitation() {
  const [result, setResult] = useState<Result>();
  useEffect(() => {
    const token = location.hash.slice(1);
    const controller = new AbortController();
    async function load() {
      if (!RSVP_TOKEN_PATTERN.test(token)) return setResult("invalid");
      try {
        const response = await fetch("/api/rsvp/access", {
          headers: { Authorization: "Bearer " + token },
          cache: "no-store",
          redirect: "error",
          signal: controller.signal,
        });
        if (!response.ok) return setResult(response.status === 404 ? "invalid" : "unavailable");
        setResult({ invitation: await response.json(), token });
      } catch {
        if (!controller.signal.aborted) setResult("unavailable");
      }
    }
    // Keep the credential in the fragment across section navigation and refresh.
    function scroll(event: MouseEvent) {
      const anchor = event.target instanceof Element && event.target.closest('a[href^="#"]');
      if (!anchor || event.defaultPrevented || event.button !== 0) return;
      const section = document.getElementById(anchor.getAttribute("href")!.slice(1));
      if (!section) return;
      event.preventDefault();
      section.scrollIntoView();
    }
    function reopen() { location.reload(); }
    document.addEventListener("click", scroll);
    window.addEventListener("hashchange", reopen);
    void load();
    return () => {
      controller.abort();
      document.removeEventListener("click", scroll);
      window.removeEventListener("hashchange", reopen);
    };
  }, []);

  if (!result) return <p role="status">Caricamento…</p>;
  if (result === "invalid") return <WeddingHome invalid />;
  if (result === "unavailable") return <section role="alert">Servizio temporaneamente non disponibile. <button onClick={() => location.reload()}>Riprova tra poco</button></section>;
  return <WeddingHome invitation={result.invitation} credential={result.token} />;
}
