# kinger-dashboard

A local-first, configurable personal dashboard evolving into a reusable Life OS
tile platform.

Start with [PROJECT_HANDOFF.md](PROJECT_HANDOFF.md) for the current implementation,
machine setup, known gaps, and agreed roadmap. See
[DASHBOARD_SPEC.md](DASHBOARD_SPEC.md) for the detailed architecture and tile
reference.

## Quick Start

```bash
nvm use
cp .env.example .env
npm run install:all
npm run build
npm run dev
```

- Client: `http://localhost:5173`
- API: `http://localhost:3001`

Weather and stock data require the optional keys documented in `.env.example`.
macOS Calendar and Obsidian integrations require those applications and their
permissions on the machine running the server.
