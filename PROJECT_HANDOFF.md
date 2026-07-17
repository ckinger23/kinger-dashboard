# Kinger Dashboard — Project Handoff

Updated: July 17, 2026

## Product Direction

Kinger Dashboard is a local-first personal dashboard evolving into a reusable
"Life OS" platform. The immediate product has configurable, draggable tiles for
personal data. The next architectural step is to separate the dashboard core
from individual interests so other people can install tiles, configure their
own data, and eventually create tiles with a small SDK and scaffolding tool.

The guiding split is:

- **Dashboard core:** layout, settings, refresh, caching, errors, and persistence
- **Tile SDK:** typed manifests, configuration schemas, data contracts, and UI
  primitives
- **Generic tiles:** metrics, lists, timelines, scorecards, briefings, and logs
- **Personal tile pack:** semiconductors, sports, portfolio, and climbing
- **Community path:** trusted build-time packages first; sandboxed third-party
  tiles later

Arbitrary remote React code must not execute inside the dashboard. Community
tiles should remain trusted packages until an iframe sandbox and permission
model exist.

## Current Implementation

The app is a TypeScript monorepo-style project:

- `client/`: React 19, Vite, Tailwind CSS, Zustand, and react-grid-layout
- `server/`: Express API proxy, local integrations, TTL caching, and JSON config
- `server/config/dashboard.json`: persisted tile settings and layout
- `DASHBOARD_SPEC.md`: architecture and feature reference
- `docs/superpowers/`: accepted designs and implementation plans

Implemented capabilities:

- Draggable and resizable grid with persisted positions
- Settings panel for editable tile configuration
- Crypto prices through CoinGecko
- Weather through OpenWeatherMap when configured
- Stocks through Polygon when configured
- RSS headlines
- ESPN scoreboards
- Read-only Obsidian project tasks
- Morning Briefing aggregation with a saved daily focus
- Read-only macOS Calendar events

The app is intentionally usable without optional API keys. Tiles display a
specific unavailable state instead of breaking the dashboard.

## Local Integration Constraints

### macOS Calendar

- Calendar must already be running; the dashboard never launches it.
- macOS Automation permission must be granted on the machine running the server.
- Only visible, writable calendars are queried.
- Read-only subscriptions such as Holidays and Birthdays are skipped because
  Calendar's JXA bridge can hang while date-filtering them.

### Obsidian

- Obsidian must already be running with its CLI enabled.
- The dashboard checks the process before calling the CLI and does not launch
  the app.
- Requests are cached and coalesced to avoid repeated local processes.

These integrations execute on the host running `server/`. When using Cursor
Remote SSH, that means permissions and apps must be configured on the Mac Mini.

## Fresh Machine Setup

Prerequisites:

- macOS for Calendar and Obsidian integrations
- Node.js 24 (`.nvmrc`)
- npm
- Git and GitHub SSH access

```bash
git clone git@github.com:ckinger23/kinger-dashboard.git
cd kinger-dashboard
nvm use
cp .env.example .env
npm run install:all
npm run build
npm run dev
```

The client runs at `http://localhost:5173` and the API at
`http://localhost:3001`.

Optional environment values:

```dotenv
OPENWEATHER_API_KEY=
POLYGON_API_KEY=
PORT=3001
CORS_ORIGIN=http://localhost:5173
VITE_API_BASE=
```

Do not commit `.env` or machine-specific `.env.*` files.

## Remote Worker Workflow

1. Clone the repository on the Mac Mini.
2. Enable **System Settings → General → Sharing → Remote Login**.
3. Connect from Cursor using Anysphere's **Remote - SSH** extension.
4. Open the cloned folder in the remote Cursor window.
5. Run installation, builds, and development commands in the remote terminal.
6. Use macOS Screen Sharing when Calendar, Obsidian, Keychain, or Automation
   permission dialogs require GUI access.

Keep feature work on a branch and avoid committing local layout changes unless
they intentionally update the default dashboard configuration.

## Verification Commands

```bash
npm run build
git diff --check
git status --short
```

There is not yet an automated test suite or ESLint configuration. Until those
are added, the TypeScript and production builds are the primary automated
verification gates.

## Known Gaps

- No authentication; do not expose the Express API publicly
- JSON persistence is single-machine and single-user
- `dashboard.json` combines default configuration with runtime state
- No automated tests or lint command
- No formal tile manifest, SDK, or plugin boundary
- No database for historical data such as climbing sessions or portfolio values
- No scheduler for durable background ingestion
- AI summaries, X search, and source citations are not implemented
- Hosted Calendar requires a separate provider such as Google Calendar OAuth

## Recommended Roadmap

### 1. Tile Platform Foundation

- Create a typed tile registry and manifest contract
- Move dimensions, labels, refresh behavior, and config metadata out of
  `Dashboard.tsx`
- Add reusable loading, unavailable, stale, and error states
- Preserve existing tiles as reference implementations

### 2. Generic Tile Primitives

- Metric and change indicator
- List/feed
- Timeline/calendar
- Scorecard
- Briefing/summary
- Log and streak

### 3. Semiconductor Intelligence Reference Tile

- Track NVDA, TSMC, ASML, AVGO, and configurable symbols
- Combine market data, filings, earnings, reputable news, and cited Grok
  `web_search`/`x_search` summaries
- Cache AI synthesis and run it on demand or a few times daily
- Clearly label rumors and unverified claims

### 4. Persistence and Climbing Log

- Introduce SQLite behind a storage interface
- Record sessions, climbs, attempts, sends, grades, and training streaks
- Keep layout and user settings separate from historical records

### 5. Sports and Investing

- Expand scores to odds comparisons
- Investigate the selected pick'em provider before committing to an integration
- Add portfolio data through manual import or a read-only provider first
- Keep deterministic risk calculations separate from AI commentary

### 6. Tile Creator

- Add a package such as `create-kinger-tile`
- Scaffold a manifest, server provider, component, fixtures, and tests
- Add a local tile preview and validation workflow

### 7. Hosted and Community Use

- Add authentication and per-user persistence
- Move to hosted storage when multi-device synchronization is required
- Add capability permissions and iframe isolation before accepting untrusted
  community code

## Recommended Next Task

Start with the **Tile Platform Foundation**. Extract the existing hard-coded
renderer map and layout metadata into a typed registry without changing visible
behavior. The Semiconductor Intelligence tile should then become the first new
tile built entirely through that interface.
