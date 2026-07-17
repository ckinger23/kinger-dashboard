# macOS Calendar Integration Design

## Goal

Add read-only calendar data to the local dashboard and Morning Briefing without
requiring OAuth credentials or allowing the dashboard to repeatedly launch the
Calendar app.

## Architecture

Define a server-side `CalendarProvider` interface and implement
`MacOSCalendarProvider` with JavaScript for Automation (JXA) through
`osascript -l JavaScript`. A new `/api/calendar` route exposes normalized events
for today through the next three days from writable account calendars.

The provider checks that Calendar is already running before invoking JXA. The
route coalesces concurrent requests and caches successful results for five
minutes.

## Data Model

Each event includes:

- Stable event ID
- Title
- Start and end timestamps
- All-day status
- Calendar name and color when available
- Location when available

The route returns events sorted by start time and grouped on the client.

## User Experience

Add a Calendar tile showing upcoming events across all visible, writable
calendars. The Morning Briefing shows the next event occurring today.

Read-only subscription calendars (such as Holidays and Birthdays) are skipped.
On current macOS versions, Calendar's JXA bridge can hang indefinitely while
date-filtering those calendars.

If Calendar is closed, Automation permission is denied, or no events exist, the
dashboard remains usable and shows a concise state. It never starts Calendar
automatically.

## Hosting Path

The `CalendarProvider` boundary permits a future Google Calendar provider
without changing the route response or client components.

## Verification

- Typecheck and build client/server.
- Confirm Calendar-closed requests return a safe 503 without launching it.
- Confirm Calendar-open requests return normalized JSON after permission is
  granted.
- Confirm duplicate requests use one in-flight process and then cache.
- Confirm Calendar tile and Morning Briefing degrade gracefully.
