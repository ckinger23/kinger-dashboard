import { Router } from "express";
import {
  CalendarProviderError,
  MacOSCalendarProvider,
  type CalendarResult,
} from "../lib/calendarProvider.js";
import { cache } from "../lib/cache.js";

const CALENDAR_TTL_MS = 5 * 60_000;
const provider = new MacOSCalendarProvider();
let inFlight: Promise<CalendarResult> | null = null;
type CachedCalendarResult = CalendarResult & { updatedAt: number };

function calendarRange(): { start: Date; end: Date } {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(end.getDate() + 4);
  return { start, end };
}

export const calendarRouter = Router();

calendarRouter.get("/", async (_req, res) => {
  const { start, end } = calendarRange();
  const cacheKey = `calendar:${start.toISOString()}:${end.toISOString()}`;
  const cached = cache.get<CachedCalendarResult>(cacheKey);

  if (cached) {
    res.json({ ...cached, fromCache: true });
    return;
  }

  try {
    if (!inFlight) {
      inFlight = provider.listEvents(start, end).finally(() => {
        inFlight = null;
      });
    }

    const result = await inFlight;
    const payload = { ...result, updatedAt: Date.now() };
    cache.set(cacheKey, payload, CALENDAR_TTL_MS);
    res.json({ ...payload, fromCache: false });
  } catch (error) {
    if (error instanceof CalendarProviderError) {
      const status =
        error.code === "NOT_RUNNING" || error.code === "PERMISSION_DENIED"
          ? 503
          : 500;
      res.status(status).json({
        error: error.message,
        available: false,
        code: error.code,
      });
      return;
    }

    console.error("calendar route error:", error);
    res.status(500).json({
      error: "Failed to load Calendar events",
      available: false,
    });
  }
});
