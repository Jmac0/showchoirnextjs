import {
  calendarFileUrl,
  googleCalendarUrl,
  nextRehearsal,
  parseRehearsalTime,
} from "@/src/lib/calendarEvent";

describe("Rehearsal times from Contentful", () => {
  it.each([
    ["8pm - 9:30pm", 1200, 1290],
    ["10:30 am - 12pm", 630, 720],
    ["8:00 - 9:30pm", 1200, 1290],
    ["11 - 12:30pm", 660, 750],
  ])("reads %s", (time, start, end) => {
    expect(parseRehearsalTime(time)).toEqual({ start, end });
  });

  it.each([undefined, "", "evenings", "8pm", "20:00 - 21:30", "9pm - 8pm"])(
    "gives nothing for %s",
    (time) => {
      expect(parseRehearsalTime(time)).toBeNull();
    }
  );
});

describe("The next rehearsal", () => {
  const tuesdays = { choirDayOfWeek: "Tuesday", time: "8pm - 9:30pm" };

  it("is tonight if it hasn't started, otherwise next week", () => {
    const at = (now: string) =>
      nextRehearsal({ ...tuesdays, now: new Date(now) })?.date;
    expect(at("2027-02-02T19:00:00Z")).toBe("2027-02-02");
    expect(at("2027-02-02T20:30:00Z")).toBe("2027-02-09");
  });

  it("skips holidays, and starts again on the day they're back", () => {
    const next = nextRehearsal({
      ...tuesdays,
      now: new Date("2027-02-10T12:00:00Z"),
      daysOff: [{ start: "2027-02-15", back_on: "2027-02-23" }],
    });
    expect(next?.date).toBe("2027-02-23");
  });

  it("isn't before a new choir opens", () => {
    const next = nextRehearsal({
      ...tuesdays,
      notBefore: "2027-01-19",
      now: new Date("2027-01-01T12:00:00Z"),
    });
    expect(next?.date).toBe("2027-01-19");
    expect(next?.start.toISOString()).toBe("2027-01-19T20:00:00.000Z");
  });

  it("stays at 8pm in the UK when the clocks change", () => {
    // clocks go forward on 28 March 2027
    const next = nextRehearsal({
      ...tuesdays,
      now: new Date("2027-03-26T12:00:00Z"),
    });
    expect(next?.date).toBe("2027-03-30");
    expect(next?.start.toISOString()).toBe("2027-03-30T19:00:00.000Z");
    expect(next?.end.toISOString()).toBe("2027-03-30T20:30:00.000Z");
  });

  it("is unknown if the day or time isn't clear", () => {
    expect(nextRehearsal({ ...tuesdays, time: "evenings" })).toBeNull();
    expect(nextRehearsal({ ...tuesdays, choirDayOfWeek: "" })).toBeNull();
  });
});

describe("Calendar links", () => {
  const entry = {
    title: "Show Choir Walton - free taster",
    location: "St Andrews, Hersham Road",
    details: "Bring water",
    start: new Date("2027-01-19T20:00:00Z"),
    end: new Date("2027-01-19T21:30:00Z"),
  };

  it("fills in Google Calendar", () => {
    const { searchParams } = new URL(googleCalendarUrl(entry));
    expect(searchParams.get("dates")).toBe("20270119T200000Z/20270119T213000Z");
    expect(searchParams.get("location")).toBe("St Andrews, Hersham Road");
  });

  it("makes a calendar file, with commas escaped", () => {
    const file = decodeURIComponent(calendarFileUrl(entry));
    expect(file).toContain("DTSTART:20270119T200000Z\r\n");
    expect(file).toContain("LOCATION:St Andrews\\, Hersham Road\r\n");
  });
});
