import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

export type CalendarEvent = {
  id: string;
  title: string;
  start: string;
  end: string;
  allDay: boolean;
  calendar: string;
  calendarColor: string | null;
  location: string | null;
};

export type CalendarResult = {
  rangeStart: string;
  rangeEnd: string;
  events: CalendarEvent[];
};

export interface CalendarProvider {
  listEvents(start: Date, end: Date): Promise<CalendarResult>;
}

type CalendarProviderErrorCode =
  | "NOT_RUNNING"
  | "PERMISSION_DENIED"
  | "UNAVAILABLE"
  | "INVALID_OUTPUT";

export class CalendarProviderError extends Error {
  constructor(
    message: string,
    readonly code: CalendarProviderErrorCode,
  ) {
    super(message);
    this.name = "CalendarProviderError";
  }
}

type RawCalendarEvent = {
  id: unknown;
  title: unknown;
  start: unknown;
  end: unknown;
  allDay: unknown;
  calendar: unknown;
  calendarColor: unknown;
  location: unknown;
};

function isRawCalendarEvent(value: unknown): value is RawCalendarEvent {
  if (typeof value !== "object" || value === null) return false;
  const event = value as Record<string, unknown>;
  return (
    typeof event.id === "string" &&
    typeof event.title === "string" &&
    typeof event.start === "string" &&
    typeof event.end === "string" &&
    typeof event.allDay === "boolean" &&
    typeof event.calendar === "string"
  );
}

function normalizeEvent(raw: RawCalendarEvent): CalendarEvent | null {
  const start = new Date(raw.start as string);
  const end = new Date(raw.end as string);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return null;

  return {
    id: raw.id as string,
    title: (raw.title as string).trim() || "Untitled event",
    start: start.toISOString(),
    end: end.toISOString(),
    allDay: raw.allDay as boolean,
    calendar: (raw.calendar as string).trim() || "Calendar",
    calendarColor:
      typeof raw.calendarColor === "string" && raw.calendarColor.length > 0
        ? raw.calendarColor
        : null,
    location:
      typeof raw.location === "string" && raw.location.trim().length > 0
        ? raw.location.trim()
        : null,
  };
}

async function isCalendarRunning(): Promise<boolean> {
  try {
    await execFileAsync("pgrep", ["-x", "Calendar"], { timeout: 2_000 });
    return true;
  } catch {
    return false;
  }
}

function buildJxaScript(start: Date, end: Date): string {
  const startJson = JSON.stringify(start.toISOString());
  const endJson = JSON.stringify(end.toISOString());

  return `
const app = Application("Calendar");
const rangeStart = new Date(${startJson});
const rangeEnd = new Date(${endJson});

function safe(read, fallback) {
  try { return read(); } catch (_) { return fallback; }
}

function colorString(value) {
  if (value === null || value === undefined) return null;
  if (Array.isArray(value)) return value.join(",");
  return String(value);
}

const output = [];
const calendars = app.calendars();
const calendarNames = safe(() => app.calendars.name(), []);
const calendarColors = safe(() => app.calendars.color(), []);
const calendarWritable = safe(
  () => app.calendars.writable(),
  calendarNames.map(() => true)
);
const calendarVisibility = safe(
  () => app.calendars.visible(),
  calendarNames.map(() => true)
);

for (let index = 0; index < calendars.length; index += 1) {
  // Calendar can hang forever while querying read-only subscriptions such as
  // Holidays and Birthdays. Writable account calendars remain fast and useful.
  if (calendarWritable[index] === false) continue;
  if (calendarVisibility[index] === false) continue;
  const calendarName = calendarNames[index] || "Calendar";
  const calendarColor = colorString(calendarColors[index]);
  const events = safe(() => calendars[index].events.whose({
    _and: [
      { startDate: { _lessThan: rangeEnd } },
      { endDate: { _greaterThan: rangeStart } }
    ]
  })(), []);

  for (const event of events) {
    const eventStart = safe(() => event.startDate(), null);
    const eventEnd = safe(() => event.endDate(), null);
    if (!(eventStart instanceof Date) || !(eventEnd instanceof Date)) continue;

    output.push({
      id: String(safe(() => event.uid(), safe(() => event.id(), ""))),
      title: String(safe(() => event.summary(), "Untitled event")),
      start: eventStart.toISOString(),
      end: eventEnd.toISOString(),
      allDay: Boolean(safe(() => event.alldayEvent(), false)),
      calendar: String(calendarName),
      calendarColor,
      location: safe(() => event.location(), null)
    });
  }
}

JSON.stringify(output);
`;
}

export class MacOSCalendarProvider implements CalendarProvider {
  async listEvents(start: Date, end: Date): Promise<CalendarResult> {
    if (!(await isCalendarRunning())) {
      throw new CalendarProviderError(
        "Calendar is closed — open it once, then refresh this tile",
        "NOT_RUNNING",
      );
    }

    try {
      const { stdout } = await execFileAsync(
        "osascript",
        ["-l", "JavaScript", "-e", buildJxaScript(start, end)],
        {
          timeout: 15_000,
          maxBuffer: 4 * 1024 * 1024,
        },
      );

      let parsed: unknown;
      try {
        parsed = JSON.parse(stdout.trim()) as unknown;
      } catch {
        throw new CalendarProviderError(
          "Calendar returned malformed data",
          "INVALID_OUTPUT",
        );
      }

      if (!Array.isArray(parsed)) {
        throw new CalendarProviderError(
          "Calendar returned an unexpected response",
          "INVALID_OUTPUT",
        );
      }

      const events = parsed
        .filter(isRawCalendarEvent)
        .map(normalizeEvent)
        .filter((event): event is CalendarEvent => event !== null)
        .sort((a, b) => Date.parse(a.start) - Date.parse(b.start));

      return {
        rangeStart: start.toISOString(),
        rangeEnd: end.toISOString(),
        events,
      };
    } catch (error) {
      if (error instanceof CalendarProviderError) throw error;
      const message = error instanceof Error ? error.message : String(error);
      if (
        message.includes("-1743") ||
        message.toLowerCase().includes("not authorized") ||
        message.toLowerCase().includes("not permitted")
      ) {
        throw new CalendarProviderError(
          "Calendar permission is required in System Settings → Privacy & Security → Automation",
          "PERMISSION_DENIED",
        );
      }
      throw new CalendarProviderError(
        "Calendar events are temporarily unavailable",
        "UNAVAILABLE",
      );
    }
  }
}
