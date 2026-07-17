# Morning Briefing Design

## Goal

Add a glanceable Morning Briefing tile that combines the most useful existing
dashboard data without introducing another API key or backend orchestration
layer.

## Scope

The tile displays:

- A time-aware greeting and current date
- A user-defined daily focus
- Current weather when configured and available
- The newest headline from the existing RSS endpoint
- The most relevant live, upcoming, or recently completed sports game

Calendar data and generated AI summaries remain deferred.

## Architecture

The React tile aggregates existing `/api/weather`, `/api/news`, and
`/api/sports` endpoints with `Promise.allSettled`. Existing server-side caches
continue to control upstream request volume. The daily focus is read from the
dashboard config in Zustand and edited through the existing Settings panel.

No `/api/briefing` endpoint is added. This keeps the MVP small and avoids
duplicating orchestration logic on the server.

## Data and Configuration

Add a `briefing` tile configuration:

```json
{
  "enabled": true,
  "dailyFocus": ""
}
```

Add a wide `briefing` item to the persisted layout. Existing layouts that do
not contain the item are migrated by appending the tile without overwriting
the user's current tile positions.

## Error Handling

Each source is optional:

- Missing weather key omits the weather section.
- Failed or empty RSS feeds omit the headline.
- Failed or empty sports data omit the game.
- The tile still renders its greeting and daily focus.

The tile only shows a compact unavailable-state note when every external
source is missing.

## Refresh and Interaction

The briefing refreshes every 15 minutes and immediately after Settings are
saved. The headline opens in a new tab. Daily focus is edited in Settings.

## Verification

- Typecheck client and server.
- Confirm the tile renders without Weather and Polygon keys.
- Confirm News and Sports populate from their no-key sources.
- Confirm saving daily focus updates the tile immediately.
- Confirm existing layouts gain the briefing tile and remain draggable.
