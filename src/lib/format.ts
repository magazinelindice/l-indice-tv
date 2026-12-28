export function formatShortDate(date: Date | string): string {
  const value = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat("fr-FR", { day: "2-digit", month: "short", year: "numeric" }).format(value);
}

export function formatTime(date: Date | string): string {
  const value = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit" }).format(value);
}

export function toLocalDateTimeInput(iso: string | null | undefined): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (v: number) => String(v).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function fromLocalDateTimeInput(value: string): string | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value);
  if (!match) return null;
  const [, y, mo, d, h, mi] = match.map(Number);
  const date = new Date(y, mo - 1, d, h, mi);
  if (date.getFullYear() !== y || date.getMonth() !== mo - 1 || date.getDate() !== d || date.getHours() !== h || date.getMinutes() !== mi) return null;
  return date.toISOString();
}

export type ContentStatusBadge = { label: string; tone: "published" | "scheduled-pending" | "scheduled-done" | "draft" };

export function getContentStatusBadge(item: { status: string; published_at: string }): ContentStatusBadge {
  if (item.status === "scheduled") {
    const date = new Date(item.published_at);
    if (!Number.isNaN(date.getTime()) && date.getTime() > Date.now()) {
      return { label: `Programmé — ${formatShortDate(date)} ${formatTime(date)}`, tone: "scheduled-pending" };
    }
    return { label: "Publié (programmé)", tone: "scheduled-done" };
  }
  return item.status === "published"
    ? { label: "Publié", tone: "published" }
    : { label: "Brouillon", tone: "draft" };
}
