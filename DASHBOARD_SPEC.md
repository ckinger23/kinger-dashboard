# Personal Dashboard — Architecture Spec & Claude Code Handoff

## Project Overview

A locally-run personal dashboard built with a React frontend and Node.js backend.
The dashboard is composed of configurable, draggable "tiles" that display live data
from various APIs and local sources. Designed local-first, but architected to be
deployable to a hosted environment in the future.

---

## Tech Stack

| Layer | Choice | Reason |
|---|---|---|
| Frontend | React + Vite | Fast dev server, great ecosystem, component model fits tiles perfectly |
| Tile Layout | react-grid-layout | Drag, resize, and persist tile positions out of the box |
| Styling | Tailwind CSS | Utility-first, easy dark mode, no CSS file sprawl |
| Backend | Node.js + Express | Lightweight, easy to run locally, good path to deployment |
| Config Storage | JSON file (local) | Simple, human-readable, swap for SQLite/Postgres later if hosted |
| Package Manager | npm | Standard |

---

## Project Structure

```
kinger-dash/
├── client/                    # React frontend (Vite)
│   ├── src/
│   │   ├── components/
│   │   │   ├── Dashboard.jsx       # Main grid layout
│   │   │   ├── TileWrapper.jsx     # Shell around each tile (header, controls)
│   │   │   └── tiles/
│   │   │       ├── CryptoTile.jsx
│   │   │       ├── StocksTile.jsx
│   │   │       ├── WeatherTile.jsx
│   │   │       ├── NewsTile.jsx
│   │   │       ├── SportsTile.jsx
│   │   │       ├── ProjectBoardTile.jsx
│   │   │       ├── IdeaBoardTile.jsx
│   │   │       ├── ObsidianTile.jsx
│   │   │       ├── ResearchQueueTile.jsx
│   │   │       ├── HealthTile.jsx
│   │   │       ├── CalendarTile.jsx
│   │   │       └── MorningBriefingTile.jsx
│   │   ├── hooks/
│   │   │   └── useTileData.js      # Generic data fetching hook for tiles
│   │   ├── store/
│   │   │   └── dashboardStore.js   # Zustand store for layout + tile config
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── index.html
│   └── vite.config.js
│
├── server/                    # Express backend
│   ├── routes/
│   │   ├── crypto.js
│   │   ├── stocks.js
│   │   ├── weather.js
│   │   ├── news.js
│   │   ├── sports.js
│   │   ├── obsidian.js         # All Obsidian CLI calls (tasks, notes, daily, search)
│   │   └── health.js
│   ├── config/
│   │   └── dashboard.json      # Tile layout + per-tile config (persisted)
│   └── index.js                # Express entry point
│
├── .env                        # API keys (never commit this)
├── .env.example                # Template for required keys
├── package.json                # Root package.json with dev scripts
└── DASHBOARD_SPEC.md           # This file
```

---

## Tile Inventory

### Phase 1 — Build First (highest ROI, easiest APIs)

#### 1. Crypto Tile
- **API:** CoinGecko (https://api.coingecko.com/api/v3) — **no API key required**
- **Endpoint:** `/simple/price?ids=bitcoin,ethereum,solana&vs_currencies=usd&include_24hr_change=true`
- **Features:** Price, 24h % change, color-coded up/down, configurable coin list
- **Refresh:** Every 60 seconds

#### 2. Weather Tile
- **API:** OpenWeatherMap (https://openweathermap.org/api) — free tier
- **Env var:** `OPENWEATHER_API_KEY`
- **Endpoint:** `/data/2.5/weather?q={city}&appid={key}&units=imperial`
- **Features:** Current temp, conditions, icon, high/low, configurable location
- **Refresh:** Every 30 minutes

#### 3. Stocks Tile
- **API:** Alpha Vantage (https://www.alphavantage.co) — free tier (25 req/day)
- **Env var:** `ALPHAVANTAGE_API_KEY`
- **Alternative:** Polygon.io (better free tier, recommended)
- **Env var:** `POLYGON_API_KEY`
- **Features:** Price, % change, sparkline if possible, configurable tickers
- **Refresh:** Every 5 minutes (respect free tier limits)

#### 4. News Headlines Tile
- **API:** NewsAPI.org (https://newsapi.org) — free tier for dev/local use
- **Env var:** `NEWS_API_KEY`
- **Alternative:** RSS feeds via rss-parser npm package (no key needed)
- **Features:** Top headlines, configurable source/category, clickable links
- **Refresh:** Every 15 minutes

#### 5. Morning Briefing Tile
- **Data sources:** Aggregates Weather + Calendar + top News headline + user's daily focus
- **Features:** Single glanceable summary card, text input for "Today's focus"
- **Note:** Build this after Weather and News tiles are working

#### 6. Project Board Tile
- **Data source:** Obsidian CLI — `obsidian tasks todo path="Projects" format=json`
- **Features:** List of open tasks from the Projects/ vault folder, grouped by note (one note = one project), click note name to open in Obsidian, quick-add task to a project note
- **Requires:** Obsidian running + Projects/ folder in vault

#### 7. Idea Board Tile
- **Data source:** Obsidian CLI — `obsidian tasks todo path="Ideas" format=json`
- **Features:** Open tasks/ideas from Ideas/ vault folder, quick-capture new idea (creates new note via `obsidian create`)
- **Requires:** Obsidian running + Ideas/ folder in vault

#### 8. Research Queue Tile
- **Data source:** Obsidian CLI — `obsidian tasks todo path="Research" format=json`
- **Features:** Open research items from Research/ vault folder, mark done via `obsidian task toggle`
- **Requires:** Obsidian running + Research/ folder in vault

> **Note:** Tiles 6, 7, and 8 all share the same backend route (`server/routes/obsidian.js`)
> and the same frontend pattern — only the `path=` argument differs. Build one, clone for the others.

---

### Phase 2 — Build Next

#### 9. Sports Scores Tile
- **API:** ESPN unofficial API — no key required
- **Base URL:** `https://site.api.espn.com/apis/site/v2/sports/{sport}/{league}/scoreboard`
- **Example:** `.../sports/basketball/nba/scoreboard`
- **Features:** Live/recent scores, configurable leagues (NBA, NFL, MLB, etc.)
- **Note:** Unofficial API — may break without warning, build defensively

#### 10. Obsidian Tile
- **Integration:** Official Obsidian CLI (enabled via Obsidian desktop app settings)
- **No plugin or API key required** — CLI is called directly from the Node.js backend via `child_process.exec()`
- **Requirement:** Obsidian desktop app must be running
- **Backend pattern:**
  ```js
  const { exec } = require('child_process');
  const util = require('util');
  const execAsync = util.promisify(exec);
  async function obsidian(cmd) {
    const { stdout } = await execAsync(`obsidian ${cmd}`);
    return stdout;
  }
  ```
- **Key CLI commands for the tile:**
  | Feature | Command |
  |---|---|
  | Recent notes | `obsidian recents format=json` |
  | All open tasks | `obsidian tasks todo format=json` |
  | Read daily note | `obsidian daily:read` |
  | Quick capture | `obsidian daily:append content="<text>"` |
  | Search vault | `obsidian search:context query="<text>" format=json` |
  | Create note | `obsidian create name="<name>" content="<text>"` |
  | List tags | `obsidian tags counts sort=count format=json` |
  | Read any note | `obsidian read file="<name>"` |
- **Suggested tile features:**
  - Recent notes list with click-to-open
  - Open tasks across entire vault (filterable by tag or folder)
  - Daily note preview with quick-append input
  - Vault search bar
- **Vault folder structure for dashboard integration (Option B — folder-based):**
  ```
  Your Vault/
  ├── Projects/       → one note per project, tasks inside each note
  ├── Ideas/          → one note per idea, tasks/notes inside
  └── Research/       → one note per research item, tasks inside
  ```
- **Dashboard queries per category:**
  | Tile View | CLI Command |
  |---|---|
  | Project tasks | `obsidian tasks todo path="Projects" format=json` |
  | Idea tasks | `obsidian tasks todo path="Ideas" format=json` |
  | Research tasks | `obsidian tasks todo path="Research" format=json` |
  | All open tasks | `obsidian tasks todo format=json` |
- **Note-taking pattern:** Create one note per project/idea/research item. Tasks inside
  that note represent action items. The note body holds context, links, and details.
  Example `Projects/Dashboard Build.md`:
  ```markdown
  ## Dashboard Build
  Started: 2026-03-10

  Building a personal dashboard with configurable tiles.

  ## Tasks
  - [ ] Scaffold project structure
  - [ ] Wire up crypto tile
  - [ ] Wire up weather tile
  - [x] Write spec document
  ```
- **Important:** The Project Board, Idea Board, and Research Queue tiles from the original
  spec are now powered entirely by this Obsidian folder structure — no separate local JSON
  files needed for those. Remove `server/data/projects.json`, `ideas.json`, and
  `research.json` from the project.
- **Error handling:** Always check if Obsidian is running before calling the CLI. Wrap calls
  in try/catch and return a graceful "Obsidian is not running" state to the tile.

#### 11. Calendar Tile
- **API:** Google Calendar API — requires OAuth2 setup
- **Env vars:** `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REFRESH_TOKEN`
- **Features:** Today's events, next 3 days, event times and titles
- **Note:** OAuth setup is the most complex auth in this project — save for Phase 2

---

### Phase 3 — Stretch Goals

#### 12. Health / Oura Ring Tile
- **API:** Oura Ring API v2 (https://cloud.ouraring.com/v2/docs)
- **Env var:** `OURA_ACCESS_TOKEN` (personal access token from Oura dashboard)
- **Endpoints:** `/v2/usercollection/daily_sleep`, `/v2/usercollection/daily_activity`, `/v2/usercollection/daily_readiness`
- **Features:** Readiness score, sleep score, HRV, steps, active calories
- **Refresh:** Once daily (data updates in the morning)

#### 13. GitHub Activity Tile
- **API:** GitHub REST API — optional personal access token for higher rate limits
- **Env var:** `GITHUB_TOKEN` (optional)
- **Features:** Recent commits, open PRs, contribution streak
- **Refresh:** Every 10 minutes

---

## Configuration Model

Tile configuration lives in `server/config/dashboard.json`. This file is read on app
start and written back whenever the user moves, resizes, or configures a tile.

```json
{
  "layout": [
    { "i": "crypto", "x": 0, "y": 0, "w": 4, "h": 3 },
    { "i": "weather", "x": 4, "y": 0, "w": 3, "h": 3 },
    { "i": "stocks", "x": 7, "y": 0, "w": 5, "h": 3 }
  ],
  "tiles": {
    "crypto": {
      "enabled": true,
      "coins": ["bitcoin", "ethereum", "solana"]
    },
    "weather": {
      "enabled": true,
      "city": "New York",
      "units": "imperial"
    },
    "stocks": {
      "enabled": true,
      "tickers": ["AAPL", "NVDA", "SPY"]
    },
    "news": {
      "enabled": true,
      "category": "technology",
      "country": "us"
    }
  }
}
```

---

## Environment Variables

Create a `.env` file in the root (never commit this). See `.env.example` for the template.

```
# Required for Phase 1
OPENWEATHER_API_KEY=your_key_here
NEWS_API_KEY=your_key_here
POLYGON_API_KEY=your_key_here        # OR ALPHAVANTAGE_API_KEY

# Required for Phase 2
# Note: Obsidian uses the official CLI — no API key needed
GOOGLE_CLIENT_ID=your_key_here
GOOGLE_CLIENT_SECRET=your_key_here
GOOGLE_REFRESH_TOKEN=your_token_here

# Optional
OURA_ACCESS_TOKEN=your_token_here
GITHUB_TOKEN=your_token_here

# Server
PORT=3001
```

---

## Dev Scripts (root package.json)

```json
{
  "scripts": {
    "dev": "concurrently \"npm run server\" \"npm run client\"",
    "client": "cd client && npm run dev",
    "server": "node server/index.js",
    "install:all": "npm install && cd client && npm install"
  }
}
```

Run `npm run dev` from the root to start both the frontend (port 5173) and backend (port 3001).

---

## Suggested Claude Code Starting Prompt

Paste this into Claude Code to kick off the build:

---

> I'm building a personal dashboard called **kinger-dash**. The full spec is in `DASHBOARD_SPEC.md` in the project root — read it before starting.
>
> **Step 0 — Aesthetic direction (do this before any code):**
> Consult the **frontend-design** plugin. Based on its principles, commit to a bold, specific visual concept for this dashboard before writing a single line of UI code. This is a personal data dashboard — think along the lines of retro-futuristic terminal, editorial dark mode, or dense information design (Bloomberg/Reuters aesthetic). Choose a direction, define:
> - A font pairing (nothing generic — no Inter, Roboto, or Arial)
> - A color palette with a dominant dark base and 1-2 sharp accent colors as CSS variables
> - A background treatment (gradient mesh, noise texture, or layered transparency — not flat solid color)
> - A motion approach (staggered tile load-in, subtle hover states on tile cards)
>
> State your chosen concept briefly before scaffolding so it's clear what direction you're committing to.
>
> **Step 1 — Scaffold and build:**
>
> 1. Set up the root `package.json` with dev scripts using `concurrently`
> 2. Initialize the Vite + React frontend in `client/` with Tailwind CSS and `react-grid-layout`
> 3. Set up the Express backend in `server/` with routes for crypto, weather, and stocks
> 4. Create a working `Dashboard.jsx` with a draggable, resizable grid and a `TileWrapper` component
> 5. Implement three live tiles: **CryptoTile** (CoinGecko), **WeatherTile** (OpenWeatherMap), and **StocksTile** (Polygon.io)
> 6. Persist the tile layout to `server/config/dashboard.json` whenever tiles are moved or resized
> 7. Create `.env.example` with all the variable names from the spec
>
> **Step 2 — Review:**
> Once the app is running, use the **web-design-guidelines** plugin to audit the frontend code against the Vercel Labs Web Interface Guidelines. Fix any flagged issues before considering v1 complete.

---

## Future / Hosted Version Considerations

- Swap `server/data/*.json` for a SQLite database (better-sqlite3) or Postgres
- Add user auth (single user is fine — just protect the API with a session secret)
- Move API keys to environment variables on the hosting platform (Railway, Fly.io, Render all work well)
- The Obsidian CLI integration won't work hosted (requires local desktop app) — for a hosted version, consider either a scheduled vault export to a database, or switching to the Obsidian Local REST API plugin pointed at a home server
- Google Calendar OAuth will need redirect URIs updated for the hosted domain
