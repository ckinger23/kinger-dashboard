# Personal Dashboard — Architecture Spec

## Project Overview

A locally-run personal dashboard with a React frontend and Node.js backend.
Configurable, draggable tiles display live data from external APIs. Local-first,
with a clear path to hosted deployment.

---

## Tech Stack

| Layer | Choice | Reason |
|---|---|---|
| Frontend | React + Vite + TypeScript | Fast DX, typed tiles/components |
| Tile Layout | react-grid-layout | Drag, resize, persist positions |
| Styling | Tailwind CSS | Utility-first, design tokens via CSS variables |
| State | Zustand | Layout + tile config on the client |
| Backend | Node.js + Express + TypeScript | Local API proxy for secrets; easy to host later |
| Config Storage | JSON file via `ConfigStore` | Swap for SQLite/Postgres without changing routes |
| Package Manager | npm | Standard |

---

## MVP Scope (Phase 1)

| Tile | API | Notes |
|---|---|---|
| Crypto | CoinGecko (no key) | Price, 24h %, configurable coins |
| Weather | OpenWeatherMap | Temp, conditions, configurable city |
| Stocks | Polygon.io only | Price, %, configurable tickers |
| Grid shell | — | Drag/resize + persist layout |

## Phase 2 (in progress)

| Tile | API | Notes |
|---|---|---|
| News | RSS via `rss-parser` (no key) | Configurable feeds + headline limit |
| Sports | ESPN unofficial scoreboard | Configurable leagues; build defensively |
| Obsidian Projects | Obsidian CLI (`tasks todo path=…`) | Requires desktop app + CLI |
| Settings panel | Local config PUT | Edit tile options without editing JSON |
| Morning Briefing | Existing cached APIs | Focus + weather + headline + sports + next event; sources optional |
| Calendar | macOS Calendar via JXA | Read-only, writable calendars, next four days; local only |

**Still deferred:** More Obsidian boards, Google Calendar OAuth, Oura, GitHub.

---

## Visual Direction

Dense **editorial instrument panel** (not generic purple/dark AI dashboard):

- Fonts: Instrument Sans + IBM Plex Mono for numbers
- Palette: near-black ink base, warm paper tile surfaces, amber/teal signal colors
- Atmosphere: subtle grain + soft radial washes
- Motion: staggered tile entrance + calm hover on tile chrome

---

## Project Structure

```
kinger-dash/
├── client/                    # Vite + React + TypeScript
│   ├── src/
│   │   ├── components/
│   │   │   ├── Dashboard.tsx
│   │   │   ├── TileWrapper.tsx
│   │   │   └── tiles/
│   │   │       ├── CryptoTile.tsx
│   │   │       ├── StocksTile.tsx
│   │   │       ├── WeatherTile.tsx
│   │   │       └── NewsTile.tsx
│   │   ├── hooks/
│   │   │   └── useTileData.ts
│   │   ├── store/
│   │   │   └── dashboardStore.ts
│   │   ├── lib/
│   │   │   └── api.ts
│   │   ├── App.tsx
│   │   ├── main.tsx
│   │   └── index.css
│   └── vite.config.ts
│
├── server/                    # Express + TypeScript
│   ├── src/
│   │   ├── routes/
│   │   │   ├── crypto.ts
│   │   │   ├── stocks.ts
│   │   │   ├── weather.ts
│   │   │   ├── news.ts
│   │   │   └── config.ts
│   │   ├── lib/
│   │   │   ├── cache.ts
│   │   │   └── configStore.ts
│   │   └── index.ts
│   └── config/
│       └── dashboard.json
│
├── .env                        # Secrets (never commit)
├── .env.example
├── package.json
└── DASHBOARD_SPEC.md
```

---

## Tile Details (MVP)

### Crypto Tile
- **API:** `https://api.coingecko.com/api/v3`
- **Endpoint:** `/simple/price?ids=...&vs_currencies=usd&include_24hr_change=true`
- **Features:** Price, 24h % change, color-coded up/down, configurable coin list
- **Refresh / cache TTL:** 60 seconds

### Weather Tile
- **API:** OpenWeatherMap
- **Env:** `OPENWEATHER_API_KEY`
- **Endpoint:** `/data/2.5/weather?q={city}&appid={key}&units=imperial`
- **Features:** Temp, conditions, icon, high/low, configurable location
- **Refresh / cache TTL:** 30 minutes

### Stocks Tile
- **API:** Polygon.io (Alpha Vantage not used)
- **Env:** `POLYGON_API_KEY`
- **Features:** Price, % change, configurable tickers
- **Refresh / cache TTL:** 5 minutes

### Calendar Tile
- **Provider:** macOS Calendar via `osascript -l JavaScript` (JXA)
- **Features:** Upcoming events from writable account calendars for four days
- **Safety:** Requires Calendar to already be open; never launches or writes to it
- **Refresh / cache TTL:** 5 minutes
- **Limitation:** Read-only subscription calendars are skipped because Calendar's
  JXA bridge can hang indefinitely while querying them

---

## Configuration Model

Persisted via `ConfigStore` → default `JsonFileStore` at `server/config/dashboard.json`.

```json
{
  "layout": [
    { "i": "crypto", "x": 0, "y": 0, "w": 4, "h": 3, "minW": 3, "minH": 2 },
    { "i": "weather", "x": 4, "y": 0, "w": 3, "h": 3, "minW": 2, "minH": 2 },
    { "i": "stocks", "x": 7, "y": 0, "w": 5, "h": 3, "minW": 3, "minH": 2 },
    { "i": "briefing", "x": 0, "y": 11, "w": 12, "h": 3, "minW": 6, "minH": 3 }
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
    "briefing": {
      "enabled": true,
      "dailyFocus": ""
    }
  }
}
```

---

## Environment Variables

```
OPENWEATHER_API_KEY=
POLYGON_API_KEY=
PORT=3001
CORS_ORIGIN=http://localhost:5173
VITE_API_BASE=          # empty in local (Vite proxy); set when hosted
```

---

## Hosting Posture (cheap now, short path later)

**Already in place for hosting:**
- Secrets only on the server
- Stable `/api/*` contracts
- Vite proxy locally; `VITE_API_BASE` for production client → API URL
- `CORS_ORIGIN` env
- `ConfigStore` interface so JSON can become SQLite/Postgres without route changes

**Not yet (follow-up when hosting):**
1. Deploy server (Railway / Fly) with env keys
2. Build client with `VITE_API_BASE=https://api...`
3. Add single-user auth before public exposure
4. Optionally swap `JsonFileStore` → SQLite/Postgres

Obsidian CLI integrations (Phase 2+) require the desktop app and do not run on a
hosted server without a separate sync strategy.

---

## Phase 2+ (deferred)

- News headlines via RSS (`rss-parser`) preferred over NewsAPI
- Project / Idea / Research boards via Obsidian CLI (local only)
- Sports (ESPN unofficial — build defensively)
- Google Calendar provider (OAuth) for hosted use
- Oura Ring, GitHub activity

---

## Dev Scripts

```json
{
  "scripts": {
    "dev": "concurrently \"npm run server\" \"npm run client\"",
    "client": "npm run dev --prefix client",
    "server": "npm run dev --prefix server",
    "install:all": "npm install && npm install --prefix client && npm install --prefix server"
  }
}
```

`npm run install:all` then `npm run dev` — client on `:5173`, API on `:3001`.
