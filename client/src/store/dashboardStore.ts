import { create } from "zustand";
import { apiGet, apiPut } from "../lib/api";

export type LayoutItem = {
  i: string;
  x: number;
  y: number;
  w: number;
  h: number;
  minW?: number;
  minH?: number;
};

export type SportsLeague = {
  label: string;
  sport: string;
  league: string;
};

export type DashboardConfig = {
  layout: LayoutItem[];
  tiles: {
    crypto: {
      enabled: boolean;
      coins: string[];
    };
    weather: {
      enabled: boolean;
      city: string;
      units: "imperial" | "metric";
    };
    stocks: {
      enabled: boolean;
      tickers: string[];
    };
    news: {
      enabled: boolean;
      feeds: Array<{ name: string; url: string }>;
      limit: number;
    };
    sports: {
      enabled: boolean;
      leagues: SportsLeague[];
    };
    obsidian: {
      enabled: boolean;
      path: string;
    };
    briefing: {
      enabled: boolean;
      dailyFocus: string;
    };
    calendar: {
      enabled: boolean;
    };
  };
};

type DashboardState = {
  config: DashboardConfig | null;
  loading: boolean;
  error: string | null;
  configRevision: number;
  loadConfig: () => Promise<void>;
  setLayout: (layout: LayoutItem[]) => Promise<void>;
  saveConfig: (config: DashboardConfig) => Promise<void>;
};

export const useDashboardStore = create<DashboardState>((set, get) => ({
  config: null,
  loading: true,
  error: null,
  configRevision: 0,

  loadConfig: async () => {
    set({ loading: true, error: null });
    try {
      const config = await apiGet<DashboardConfig>("/api/config");
      set({ config, loading: false });
    } catch (error) {
      set({
        loading: false,
        error: error instanceof Error ? error.message : "Failed to load config",
      });
    }
  },

  setLayout: async (layout) => {
    if (layout.length === 0) return;
    const current = get().config;
    if (!current) return;
    const next = { ...current, layout };
    set({ config: next });
    try {
      await apiPut<DashboardConfig>("/api/config", next);
    } catch (error) {
      console.error("Failed to persist layout:", error);
    }
  },

  saveConfig: async (config) => {
    const next =
      config.layout.length === 0
        ? {
            ...config,
            layout: [
              { i: "crypto", x: 0, y: 0, w: 4, h: 3, minW: 3, minH: 2 },
              { i: "weather", x: 4, y: 0, w: 3, h: 3, minW: 2, minH: 2 },
              { i: "stocks", x: 7, y: 0, w: 5, h: 3, minW: 3, minH: 2 },
              { i: "news", x: 0, y: 3, w: 6, h: 4, minW: 4, minH: 3 },
              { i: "sports", x: 6, y: 3, w: 6, h: 4, minW: 4, minH: 3 },
              { i: "obsidian", x: 0, y: 7, w: 6, h: 4, minW: 3, minH: 3 },
              { i: "briefing", x: 0, y: 11, w: 12, h: 3, minW: 6, minH: 3 },
              { i: "calendar", x: 0, y: 14, w: 6, h: 4, minW: 4, minH: 3 },
            ],
          }
        : config;
    await apiPut<DashboardConfig>("/api/config", next);
    set((state) => ({
      config: next,
      configRevision: state.configRevision + 1,
    }));
  },
}));
