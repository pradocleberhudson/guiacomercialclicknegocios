export function onlyDigits(value: string | null | undefined): string {
  return (value ?? "").replace(/\D+/g, "");
}

export function formatBRL(cents: number): string {
  return (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

/** Formats a Brazilian phone like (11) 92010-8262. */
export function formatPhone(value: string | null | undefined): string {
  let d = onlyDigits(value);
  if (d.startsWith("55") && d.length > 11) d = d.slice(2);
  if (d.length === 11) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return value ?? "";
}

/** wa.me link with Brazil country code added when missing. */
export function whatsappLink(number: string | null | undefined, message?: string): string | null {
  let d = onlyDigits(number);
  if (d.length < 10) return null;
  if (!d.startsWith("55")) d = `55${d}`;
  const text = message ? `?text=${encodeURIComponent(message)}` : "";
  return `https://wa.me/${d}${text}`;
}

export function telLink(number: string | null | undefined): string | null {
  const d = onlyDigits(number);
  return d.length >= 8 ? `tel:+55${d}` : null;
}

export function instagramUrl(handle: string | null | undefined): string | null {
  if (!handle) return null;
  const h = handle.trim();
  if (h.startsWith("http")) return h;
  return `https://instagram.com/${h.replace(/^@/, "")}`;
}

export function facebookUrl(value: string | null | undefined): string | null {
  if (!value) return null;
  const v = value.trim();
  if (v.startsWith("http")) return v;
  return `https://facebook.com/${v.replace(/^@/, "")}`;
}

export function mapsQuery(parts: Array<string | null | undefined>): string {
  return parts.filter(Boolean).join(", ");
}

export function mapsSearchUrl(query: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

export function mapsDirectionsUrl(query: string): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(query)}`;
}

export function mapsEmbedUrl(query: string): string {
  return `https://www.google.com/maps?q=${encodeURIComponent(query)}&output=embed`;
}

export function slugify(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("pt-BR");
}

export const WEEKDAYS: Array<{ key: string; label: string }> = [
  { key: "seg", label: "Segunda" },
  { key: "ter", label: "Terça" },
  { key: "qua", label: "Quarta" },
  { key: "qui", label: "Quinta" },
  { key: "sex", label: "Sexta" },
  { key: "sab", label: "Sábado" },
  { key: "dom", label: "Domingo" },
];
