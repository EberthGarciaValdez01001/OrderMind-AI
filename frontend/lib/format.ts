const GTQ = new Intl.NumberFormat("es-GT", {
  style: "currency",
  currency: "GTQ",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function money(value: number): string {
  return GTQ.format(value).replace("GTQ", "Q").replace(/\s+/g, " ").trim();
}

export function compactMoney(value: number): string {
  if (value >= 1000) return `Q${(value / 1000).toFixed(1)}k`;
  return `Q${value.toFixed(0)}`;
}

export function number(value: number): string {
  return new Intl.NumberFormat("en-US").format(value);
}

export function percent(value: number, digits = 1): string {
  return `${value.toFixed(digits)}%`;
}

const dateFmt = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
  timeZone: "America/Guatemala",
});

const dayFmt = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  timeZone: "America/Guatemala",
});

const longDayFmt = new Intl.DateTimeFormat("en-US", {
  weekday: "long",
  month: "long",
  day: "numeric",
  timeZone: "America/Guatemala",
});

export function dateTime(iso: string): string {
  return dateFmt.format(new Date(iso)).replace(",", " ·");
}

export function shortDate(iso: string): string {
  return dayFmt.format(new Date(iso));
}

export function longDate(iso: string): string {
  return longDayFmt.format(new Date(iso));
}

export function timeOnly(iso: string): string {
  return new Intl.DateTimeFormat("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "America/Guatemala",
  }).format(new Date(iso));
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}
