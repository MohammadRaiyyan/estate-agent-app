/**
 * Human-friendly dates, localized with Intl (no date library needed).
 * Pure functions: `now` is a parameter so they are easy to test.
 */
const DAY_MS = 24 * 60 * 60 * 1000;

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

/** Whole calendar days from `now` to `date` (in the user's time zone). */
function dayDifference(date: Date, now: Date): number {
  return Math.round((startOfDay(date) - startOfDay(now)) / DAY_MS);
}

function capitalize(text: string, locale: string): string {
  return text.charAt(0).toLocaleUpperCase(locale) + text.slice(1);
}

/**
 * A calendar date such as a viewing ("2030-01-07"):
 *   near dates → "Tomorrow, Wed, Jan 7" / "In 3 days, Fri, Jan 9"
 *   later      → "Wed, Jan 7, 2031"
 */
export function formatCalendarDate(isoDate: string, locale: string, now = new Date()): string {
  const [year, month, day] = isoDate.split("-").map(Number) as [number, number, number];
  const date = new Date(year, month - 1, day);
  const days = dayDifference(date, now);

  if (Math.abs(days) <= 6) {
    const relative = new Intl.RelativeTimeFormat(locale, { numeric: "auto" }).format(days, "day");
    const short = new Intl.DateTimeFormat(locale, {
      weekday: "short",
      month: "short",
      day: "numeric",
    });
    return `${capitalize(relative, locale)}, ${short.format(date)}`;
  }
  return new Intl.DateTimeFormat(locale, {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

/**
 * A moment such as when a message was sent:
 *   today     → "2:45 PM"
 *   yesterday → "Yesterday, 2:45 PM"
 *   older     → "Mon, Jan 5, 2:45 PM"
 */
export function formatTimestamp(timestamp: number, locale: string, now = new Date()): string {
  const date = new Date(timestamp);
  const time = new Intl.DateTimeFormat(locale, { hour: "numeric", minute: "2-digit" }).format(date);
  const days = dayDifference(date, now);

  if (days === 0) return time;
  if (days === -1) {
    const yesterday = new Intl.RelativeTimeFormat(locale, { numeric: "auto" }).format(-1, "day");
    return `${capitalize(yesterday, locale)}, ${time}`;
  }
  return new Intl.DateTimeFormat(locale, {
    weekday: "short",
    month: "short",
    day: "numeric",
    ...(date.getFullYear() === now.getFullYear() ? {} : { year: "numeric" }),
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}
