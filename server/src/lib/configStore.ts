import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

export type LayoutItem = {
  i: string;
  x: number;
  y: number;
  w: number;
  h: number;
  minW?: number;
  minH?: number;
};

export type CryptoTileConfig = {
  enabled: boolean;
  coins: string[];
};

export type WeatherTileConfig = {
  enabled: boolean;
  city: string;
  units: "imperial" | "metric";
};

export type StocksTileConfig = {
  enabled: boolean;
  tickers: string[];
};

export type NewsFeedConfig = {
  name: string;
  url: string;
};

export type NewsTileConfig = {
  enabled: boolean;
  feeds: NewsFeedConfig[];
  limit: number;
};

export type SportsLeagueConfig = {
  label: string;
  sport: string;
  league: string;
};

export type SportsTileConfig = {
  enabled: boolean;
  leagues: SportsLeagueConfig[];
};

export type ObsidianTileConfig = {
  enabled: boolean;
  path: string;
};

export type BriefingTileConfig = {
  enabled: boolean;
  dailyFocus: string;
};

export type CalendarTileConfig = {
  enabled: boolean;
};

export type DashboardConfig = {
  layout: LayoutItem[];
  tiles: {
    crypto: CryptoTileConfig;
    weather: WeatherTileConfig;
    stocks: StocksTileConfig;
    news: NewsTileConfig;
    sports: SportsTileConfig;
    obsidian: ObsidianTileConfig;
    briefing: BriefingTileConfig;
    calendar: CalendarTileConfig;
  };
};

export interface ConfigStore {
  read(): Promise<DashboardConfig>;
  write(config: DashboardConfig): Promise<void>;
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const defaultConfigPath = path.resolve(
  __dirname,
  "../../config/dashboard.json",
);

function appendDashboardLayouts(layout: LayoutItem[]): LayoutItem[] {
  let next = layout;
  if (next.some((item) => item.i === "briefing")) {
    next = next.map((item) =>
      item.i === "briefing" && (item.w < 6 || item.h < 3)
        ? { ...item, w: 12, h: 3, minW: 6, minH: 3 }
        : item,
    );
  } else {
    const y = next.reduce(
      (lowest, item) => Math.max(lowest, item.y + item.h),
      0,
    );
    next = [
      ...next,
      { i: "briefing", x: 0, y, w: 12, h: 3, minW: 6, minH: 3 },
    ];
  }

  if (next.some((item) => item.i === "calendar")) {
    next = next.map((item) =>
      item.i === "calendar" && (item.w < 4 || item.h < 3)
        ? { ...item, w: 6, h: 4, minW: 4, minH: 3 }
        : item,
    );
  } else {
    const y = next.reduce(
      (lowest, item) => Math.max(lowest, item.y + item.h),
      0,
    );
    next = [
      ...next,
      { i: "calendar", x: 0, y, w: 6, h: 4, minW: 4, minH: 3 },
    ];
  }

  return next;
}

function normalizeConfig(config: DashboardConfig): DashboardConfig {
  return {
    ...config,
    layout: appendDashboardLayouts(config.layout),
    tiles: {
      ...config.tiles,
      briefing: config.tiles.briefing ?? {
        enabled: true,
        dailyFocus: "",
      },
      calendar: config.tiles.calendar ?? {
        enabled: true,
      },
    },
  };
}

export class JsonFileStore implements ConfigStore {
  constructor(private filePath: string = defaultConfigPath) {}

  async read(): Promise<DashboardConfig> {
    const raw = await readFile(this.filePath, "utf8");
    return normalizeConfig(JSON.parse(raw) as DashboardConfig);
  }

  async write(config: DashboardConfig): Promise<void> {
    await writeFile(this.filePath, `${JSON.stringify(config, null, 2)}\n`, "utf8");
  }
}

export const configStore: ConfigStore = new JsonFileStore();
