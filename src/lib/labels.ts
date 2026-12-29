export const statusLabels = {
  NOT_STARTED: "Por iniciar",
  IN_PROGRESS: "En progreso",
  IN_REVIEW: "En revisión",
  COMPLETED: "Completado",
} as const;

export const phaseLabels = {
  DISCOVERY: "Descubrimiento",
  DESIGN: "Diseño",
  DEVELOPMENT: "Desarrollo",
  CONTENT: "Contenido",
  ADVERTISING: "Publicidad",
  SUPPORT: "Soporte",
  CLOSURE: "Cierre",
} as const;

export const priorityLabels = { HIGH: "Alta", MEDIUM: "Media", LOW: "Baja" } as const;
export const statusTone = { NOT_STARTED: "muted", IN_PROGRESS: "lime", IN_REVIEW: "amber", COMPLETED: "green" } as const;

export const serviceOptions = [
  "Páginas web a medida",
  "WordPress/WooCommerce",
  "Meta Ads",
  "Facebook",
  "Instagram",
  "Fotografía",
  "Edición de video",
  "Subida de contenidos",
  "Soporte",
  "Conexiones vía API",
] as const;

// MySQL returns date-only project fields as midnight UTC (pool timezone Z).
// Keep their calendar day. History and other instants still use date().
const projectFormatter = new Intl.DateTimeFormat("es-PA", {
  dateStyle: "medium",
  timeZone: "UTC",
});

export function projectDate(value: Date | string | number) {
  return projectFormatter.format(new Date(value));
}

export const date = (value: Date | string | number) => {
  const raw = String(value);
  const calendarValue = /^\d{4}-\d{2}-\d{2}$/.test(raw)
    ? new Date(`${raw}T12:00:00Z`)
    : new Date(value);
  return new Intl.DateTimeFormat("es-PA", {
    dateStyle: "medium",
    timeZone: "America/Panama",
  }).format(calendarValue);
};

export const money = (value: number | string | null | undefined) => new Intl.NumberFormat("es-PA", {
  style: "currency",
  currency: "USD",
  currencyDisplay: "narrowSymbol",
}).format(Number(value || 0));

export function dateKey(value: Date | string) {
  if (typeof value === "string") return value.slice(0, 10);
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Panama",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(value);
  const get = (type: string) =>
    parts.find((part) => part.type === type)?.value || "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

// Compare deadlines to today's calendar day, not to the current time.
export function projectWindow(now = new Date()) {
  const today = new Date(dateKey(now) + "T00:00:00Z");
  const next = new Date(today);
  next.setUTCDate(today.getUTCDate() + 7);
  return { today, next };
}
