function legacyCopy(link: string) {
  const active = document.activeElement;
  const { scrollX, scrollY } = window;
  const field = document.createElement("textarea");
  field.readOnly = true;
  field.value = link;
  field.style.cssText = "position:fixed;top:0;left:0;opacity:0;font-size:16px";
  try {
    (active?.closest('[role="dialog"]') ?? document.body).append(field);
    field.focus({ preventScroll: true });
    field.select();
    field.setSelectionRange(0, link.length);
    return document.execCommand("copy");
  } catch {
    return false;
  } finally {
    field.remove();
    if (active instanceof HTMLElement) active.focus({ preventScroll: true });
    window.scrollTo({ left: scrollX, top: scrollY, behavior: "instant" });
  }
}

export async function copyInvite(link: string) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(link);
      return "";
    }
    if (
      !window.isSecureContext &&
      location.protocol === "http:" &&
      process.env.NODE_ENV !== "production"
    ) {
      if (legacyCopy(link)) return "";
      return "Su questa connessione HTTP la copia automatica non è disponibile.";
    }
    return "Questo browser non offre la copia automatica.";
  } catch (error) {
    return (error instanceof DOMException || error instanceof Error) &&
      error.name === "NotAllowedError"
      ? "Il browser non ha autorizzato la copia."
      : "La copia automatica non è riuscita.";
  }
}
