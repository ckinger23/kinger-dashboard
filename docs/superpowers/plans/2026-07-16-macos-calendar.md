# macOS Calendar Integration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add safe, read-only macOS Calendar events to the dashboard and Morning Briefing.

**Architecture:** A provider abstraction normalizes events from JXA. The Express route checks Calendar is running, coalesces requests, and caches successful results for five minutes. Writable account calendars are queried; read-only subscriptions are skipped because Calendar's JXA bridge hangs on them.

**Tech Stack:** TypeScript, Express, Node child processes, JXA/osascript, React, Zustand

## Global Constraints

- Never launch Calendar automatically.
- Never write to Calendar.
- Cache successful results for five minutes.
- Keep the route response provider-independent for future Google Calendar use.
- Missing permission or a closed app must not break Morning Briefing.
- No git commits unless explicitly requested.

---

### Task 1: Implement calendar provider and route

**Files:**
- Create: `server/src/lib/calendarProvider.ts`
- Create: `server/src/routes/calendar.ts`
- Modify: `server/src/index.ts`

**Interfaces:**
- Produces: `CalendarEvent`, `CalendarResult`, `CalendarProvider`
- Produces: `MacOSCalendarProvider.listEvents(start, end)`
- Produces: `GET /api/calendar`

- [x] Implement a running-process check before any `osascript` invocation.
- [x] Run JXA with ISO date bounds and parse its JSON output.
- [x] Normalize, sort, and validate event fields.
- [x] Coalesce concurrent route requests and cache success for five minutes.
- [x] Return 503 for Calendar closed/permission denied and 500 for malformed output.

### Task 2: Add Calendar tile and configuration

**Files:**
- Create: `client/src/components/tiles/CalendarTile.tsx`
- Modify: `client/src/components/Dashboard.tsx`
- Modify: `client/src/store/dashboardStore.ts`
- Modify: `server/src/lib/configStore.ts`
- Modify: `server/src/routes/config.ts`
- Modify: `server/config/dashboard.json`

**Interfaces:**
- Produces: `tiles.calendar: { enabled: boolean }`
- Consumes: `GET /api/calendar`

- [x] Add matching client/server config types and validation.
- [x] Append a Calendar layout item without moving existing tiles.
- [x] Group events by date and render time, title, calendar, and location.
- [x] Show safe closed-app and no-events states.

### Task 3: Integrate Morning Briefing and verify

**Files:**
- Modify: `client/src/components/tiles/MorningBriefingTile.tsx`
- Modify: `DASHBOARD_SPEC.md`

**Interfaces:**
- Consumes: `GET /api/calendar`
- Produces: next event today in Morning Briefing

- [x] Add Calendar to the briefing `Promise.allSettled` aggregation.
- [x] Select the next non-ended event occurring today.
- [x] Omit the Calendar section when unavailable.
- [x] Typecheck/build client and server.
- [x] Verify process count is unchanged by Calendar reads.
- [x] Verify the UI with the embedded browser.
