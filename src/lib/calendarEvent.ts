import { ukDate, ukMinutesNow } from "@/src/lib/ukDate";

/* "Add to calendar" for someone who has just booked a taster: works out the
choir's next rehearsal from the day and time typed in Contentful, skipping
holidays. Browser-safe.

If the day or time can't be understood there's no date, and so no button:
better than sending somebody to a locked hall. */

// First day off, and the day rehearsals start again ("YYYY-MM-DD")
export type DaysOff = { start: string; back_on: string };

export type Rehearsal = {
  // The UK date, "YYYY-MM-DD"
  date: string;
  start: Date;
  end: Date;
};

const WEEKDAYS = [
  "sunday",
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
];
// How far ahead to look (a long summer break is about 8 weeks)
const MAX_DAYS_AHEAD = 180;

const TIME_RANGE =
  /^\s*(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm)?\s*(?:-|–|—|to)\s*(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm)\s*$/i;

const toMinutes = (hour: string, minutes: string | undefined, half: string) =>
  (Number(hour) % 12) * 60 +
  Number(minutes || 0) +
  (half.toLowerCase() === "pm" ? 12 * 60 : 0);

// "8pm - 9:30pm" or "8:00 - 9:30pm" -> minutes since midnight, or null if it
// isn't a clear start and finish
export function parseRehearsalTime(time?: string) {
  const match = time?.match(TIME_RANGE);
  if (!match) return null;
  const [, startHour, startMins, startHalf, endHour, endMins, endHalf] = match;
  if (Number(startHour) > 12 || Number(endHour) > 12) return null;
  const end = toMinutes(endHour, endMins, endHalf);
  let start = toMinutes(startHour, startMins, startHalf || endHalf);
  // "11 - 12:30pm" starts in the morning
  if (!startHalf && start >= end) start -= 12 * 60;
  return start >= 0 && start < end ? { start, end } : null;
}

// A UK date and time as the exact moment, whether or not the clocks have
// changed. Read as if it were UTC first, then moved by however far UK time is
// from UTC on that day (0 or 60 minutes)
function ukMoment(date: string, minutes: number) {
  const asUtc = new Date(`${date}T00:00:00Z`).getTime() + minutes * 60000;
  const ukAhead = ukMinutesNow(new Date(asUtc)) - minutes;
  return new Date(asUtc - ukAhead * 60000);
}

const addDays = (date: string, days: number) => {
  // midday, so a clock change can't move it to another day
  const when = new Date(`${date}T12:00:00Z`);
  when.setUTCDate(when.getUTCDate() + days);
  return when.toISOString().slice(0, 10);
};

// The choir's next rehearsal that hasn't started yet
export function nextRehearsal({
  choirDayOfWeek,
  time,
  daysOff = [],
  // a new choir's opening day, "YYYY-MM-DD"
  notBefore,
  now = new Date(),
}: {
  choirDayOfWeek?: string;
  time?: string;
  daysOff?: DaysOff[];
  notBefore?: string | null;
  now?: Date;
}): Rehearsal | null {
  const times = parseRehearsalTime(time);
  const weekday = WEEKDAYS.indexOf((choirDayOfWeek || "").trim().toLowerCase());
  if (!times || weekday < 0) return null;

  const today = ukDate(now);
  const from = notBefore && notBefore > today ? notBefore : today;
  for (let ahead = 0; ahead <= MAX_DAYS_AHEAD; ahead += 1) {
    const date = addDays(from, ahead);
    const rightDay = new Date(`${date}T12:00:00Z`).getUTCDay() === weekday;
    const isOff = daysOff.some(
      (off) => off.start <= date && date < off.back_on
    );
    if (rightDay && !isOff) {
      const start = ukMoment(date, times.start);
      if (start > now) return { date, start, end: ukMoment(date, times.end) };
    }
  }
  return null;
}

type CalendarEntry = {
  title: string;
  location: string;
  details: string;
  start: Date;
  end: Date;
};

// 2027-01-19T20:00:00.000Z -> 20270119T200000Z
const stamp = (date: Date) =>
  date.toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");

export const googleCalendarUrl = (entry: CalendarEntry) =>
  `https://calendar.google.com/calendar/render?${new URLSearchParams({
    action: "TEMPLATE",
    text: entry.title,
    dates: `${stamp(entry.start)}/${stamp(entry.end)}`,
    location: entry.location,
    details: entry.details,
  }).toString()}`;

// Commas, semicolons, backslashes and new lines mean something in this format
const icsText = (text: string) =>
  text
    .replace(/\\/g, "\\\\")
    .replace(/([,;])/g, "\\$1")
    .replace(/\r?\n/g, "\\n");

// The file Apple Calendar and Outlook open, as a link that needs no server
export function calendarFileUrl(entry: CalendarEntry, now = new Date()) {
  const file = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Show Choir//Taster booking//EN",
    "BEGIN:VEVENT",
    `UID:taster-${stamp(entry.start)}-${entry.title
      .toLowerCase()
      .replace(/[^a-z]+/g, "-")}@show-choir.co.uk`,
    `DTSTAMP:${stamp(now)}`,
    `DTSTART:${stamp(entry.start)}`,
    `DTEND:${stamp(entry.end)}`,
    `SUMMARY:${icsText(entry.title)}`,
    `LOCATION:${icsText(entry.location)}`,
    `DESCRIPTION:${icsText(entry.details)}`,
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join("\r\n");
  return `data:text/calendar;charset=utf-8,${encodeURIComponent(file)}`;
}
