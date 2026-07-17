# Morning Briefing Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a resilient Morning Briefing tile combining daily focus, weather, news, and sports.

**Architecture:** The client aggregates existing cached API endpoints with `Promise.allSettled`. Daily focus is persisted in the existing dashboard config and edited in Settings.

**Tech Stack:** React 19, TypeScript, Zustand, Express JSON config, Tailwind CSS

## Global Constraints

- No new external APIs or API keys.
- Missing sources must not prevent the tile from rendering.
- Existing saved tile positions must be preserved.
- Do not invoke the Obsidian endpoint from the briefing.
- No git commits unless explicitly requested.

---

### Task 1: Extend dashboard configuration

**Files:**
- Modify: `server/src/lib/configStore.ts`
- Modify: `server/src/routes/config.ts`
- Modify: `server/config/dashboard.json`
- Modify: `client/src/store/dashboardStore.ts`
- Modify: `client/src/components/Dashboard.tsx`

**Interfaces:**
- Produces: `tiles.briefing: { enabled: boolean; dailyFocus: string }`
- Produces: layout item with `i: "briefing"`

- [ ] Add matching client/server briefing configuration types.
- [ ] Validate `briefing.enabled` and `briefing.dailyFocus` in the config route.
- [ ] Add the briefing tile to persisted and fallback layouts without moving existing items.
- [ ] Guard older config files by merging the missing briefing config/layout item on read.
- [ ] Run `npx tsc --noEmit` in client and server; expect no diagnostics.

### Task 2: Add Morning Briefing tile

**Files:**
- Create: `client/src/components/tiles/MorningBriefingTile.tsx`
- Modify: `client/src/components/Dashboard.tsx`

**Interfaces:**
- Consumes: `GET /api/weather`, `GET /api/news`, `GET /api/sports`
- Consumes: `useDashboardStore().config.tiles.briefing.dailyFocus`
- Produces: `MorningBriefingTile({ index }: { index?: number })`

- [ ] Fetch all three sources with `Promise.allSettled`.
- [ ] Extract current weather, first headline, and first sorted sports game.
- [ ] Render greeting/date and daily focus independently of source availability.
- [ ] Omit failed sections and show a compact note only when every source is unavailable.
- [ ] Refresh every 15 minutes and after config revision changes.
- [ ] Register the tile renderer and verify its grid item renders.

### Task 3: Add Settings control and verify

**Files:**
- Modify: `client/src/components/SettingsPanel.tsx`
- Modify: `DASHBOARD_SPEC.md`

**Interfaces:**
- Consumes/produces: `draft.tiles.briefing.dailyFocus`

- [ ] Add a Daily Focus text input under a Morning Briefing settings section.
- [ ] Save through the existing `saveConfig` flow.
- [ ] Update the dashboard spec to mark Morning Briefing implemented without Calendar.
- [ ] Run client/server TypeScript checks and `npm run build`; expect success.
- [ ] Smoke-test config and no-key behavior through the running app/API.
