import { describe, expect, it } from "vitest";
import { formatCalendarDate, formatTimestamp } from "./dates.ts";

const now = new Date(2030, 0, 6, 12, 0); // Sunday, Jan 6 2030, noon

describe("formatCalendarDate", () => {
  it("uses relative words for nearby days", () => {
    expect(formatCalendarDate("2030-01-06", "en", now)).toBe("Today, Sun, Jan 6");
    expect(formatCalendarDate("2030-01-07", "en", now)).toBe("Tomorrow, Mon, Jan 7");
    expect(formatCalendarDate("2030-01-09", "en", now)).toBe("In 3 days, Wed, Jan 9");
  });

  it("uses a full date further out", () => {
    expect(formatCalendarDate("2030-02-20", "en", now)).toBe("Wed, Feb 20, 2030");
  });

  it("is localized", () => {
    expect(formatCalendarDate("2030-01-07", "es", now)).toMatch(/^Mañana, lun/);
    expect(formatCalendarDate("2030-01-07", "ar", now)).toMatch(/^غدًا/);
  });
});

describe("formatTimestamp", () => {
  it("shows only the time for today", () => {
    expect(formatTimestamp(new Date(2030, 0, 6, 9, 5).getTime(), "en", now)).toBe("9:05 AM");
  });

  it("says yesterday", () => {
    expect(formatTimestamp(new Date(2030, 0, 5, 18, 30).getTime(), "en", now)).toBe(
      "Yesterday, 6:30 PM",
    );
  });

  it("shows the day for older messages, and the year when it differs", () => {
    expect(formatTimestamp(new Date(2030, 0, 2, 8, 0).getTime(), "en", now)).toBe(
      "Wed, Jan 2, 8:00 AM",
    );
    expect(formatTimestamp(new Date(2029, 11, 24, 8, 0).getTime(), "en", now)).toBe(
      "Mon, Dec 24, 2029, 8:00 AM",
    );
  });
});
