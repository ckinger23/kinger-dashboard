import { Router } from "express";
import { cache } from "../lib/cache.js";
import { configStore, type SportsLeagueConfig } from "../lib/configStore.js";

const SPORTS_TTL_MS = 60_000;

type EspnCompetitor = {
  homeAway?: string;
  score?: string;
  winner?: boolean;
  team?: {
    abbreviation?: string;
    displayName?: string;
    shortDisplayName?: string;
  };
};

type EspnEvent = {
  id?: string;
  name?: string;
  shortName?: string;
  date?: string;
  status?: {
    type?: {
      state?: string;
      completed?: boolean;
      detail?: string;
      shortDetail?: string;
    };
  };
  competitions?: Array<{
    competitors?: EspnCompetitor[];
  }>;
};

type EspnScoreboard = {
  events?: EspnEvent[];
};

export type SportsGame = {
  id: string;
  league: string;
  name: string;
  status: string;
  state: string;
  home: { name: string; score: string | null };
  away: { name: string; score: string | null };
  date: string | null;
};

function leagueKey(league: SportsLeagueConfig): string {
  return `${league.sport}/${league.league}`;
}

function pickTeam(competitor: EspnCompetitor | undefined): {
  name: string;
  score: string | null;
} {
  return {
    name:
      competitor?.team?.abbreviation ??
      competitor?.team?.shortDisplayName ??
      competitor?.team?.displayName ??
      "TBD",
    score: competitor?.score ?? null,
  };
}

async function fetchLeagueGames(
  league: SportsLeagueConfig,
): Promise<SportsGame[]> {
  const url = `https://site.api.espn.com/apis/site/v2/sports/${encodeURIComponent(league.sport)}/${encodeURIComponent(league.league)}/scoreboard`;
  const response = await fetch(url, {
    headers: {
      "User-Agent": "kinger-dash/0.1 (+local dashboard)",
      Accept: "application/json",
    },
  });

  if (!response.ok) {
    throw new Error(`ESPN ${league.label} failed (${response.status})`);
  }

  const data = (await response.json()) as EspnScoreboard;
  return (data.events ?? []).map((event) => {
    const competition = event.competitions?.[0];
    const competitors = competition?.competitors ?? [];
    const home = competitors.find((c) => c.homeAway === "home");
    const away = competitors.find((c) => c.homeAway === "away");
    const statusType = event.status?.type;

    return {
      id: event.id ?? `${league.league}-${event.date ?? event.name ?? "game"}`,
      league: league.label,
      name: event.shortName ?? event.name ?? "Game",
      status: statusType?.shortDetail ?? statusType?.detail ?? "Scheduled",
      state: statusType?.state ?? "pre",
      home: pickTeam(home),
      away: pickTeam(away),
      date: event.date ?? null,
    };
  });
}

export const sportsRouter = Router();

sportsRouter.get("/", async (_req, res) => {
  try {
    const config = await configStore.read();
    const leagues = config.tiles.sports.leagues;
    const cacheKey = `sports:${leagues.map(leagueKey).join("|")}`;
    const cached = cache.get<{
      updatedAt: number;
      games: SportsGame[];
    }>(cacheKey);

    if (cached) {
      res.json({ ...cached, fromCache: true });
      return;
    }

    const batches = await Promise.all(
      leagues.map(async (league) => {
        try {
          return await fetchLeagueGames(league);
        } catch (error) {
          console.error(`Sports fetch failed (${league.label}):`, error);
          return [] as SportsGame[];
        }
      }),
    );

    const games = batches.flat().sort((a, b) => {
      const stateRank = (state: string) =>
        state === "in" ? 0 : state === "pre" ? 1 : 2;
      const rankDiff = stateRank(a.state) - stateRank(b.state);
      if (rankDiff !== 0) return rankDiff;
      const aTime = a.date ? Date.parse(a.date) : 0;
      const bTime = b.date ? Date.parse(b.date) : 0;
      return aTime - bTime;
    });

    const payload = {
      updatedAt: Date.now(),
      games,
    };
    cache.set(cacheKey, payload, SPORTS_TTL_MS);
    res.json({ ...payload, fromCache: false });
  } catch (error) {
    console.error("sports route error:", error);
    res.status(500).json({ error: "Failed to fetch sports scores" });
  }
});
