import { Router } from "express";
import { cache } from "../lib/cache.js";
import {
  configStore,
  type DashboardConfig,
  type LayoutItem,
} from "../lib/configStore.js";

export const configRouter = Router();

function isLayoutItem(value: unknown): value is LayoutItem {
  if (typeof value !== "object" || value === null) return false;
  const item = value as Record<string, unknown>;
  return (
    typeof item.i === "string" &&
    typeof item.x === "number" &&
    typeof item.y === "number" &&
    typeof item.w === "number" &&
    typeof item.h === "number"
  );
}

function isNewsFeed(value: unknown): boolean {
  if (typeof value !== "object" || value === null) return false;
  const feed = value as Record<string, unknown>;
  return typeof feed.name === "string" && typeof feed.url === "string";
}

function isSportsLeague(value: unknown): boolean {
  if (typeof value !== "object" || value === null) return false;
  const league = value as Record<string, unknown>;
  return (
    typeof league.label === "string" &&
    typeof league.sport === "string" &&
    typeof league.league === "string"
  );
}

function isDashboardConfig(value: unknown): value is DashboardConfig {
  if (typeof value !== "object" || value === null) return false;
  const config = value as Record<string, unknown>;
  if (!Array.isArray(config.layout) || !config.layout.every(isLayoutItem)) {
    return false;
  }
  if (typeof config.tiles !== "object" || config.tiles === null) return false;
  const tiles = config.tiles as Record<string, unknown>;
  const crypto = tiles.crypto as Record<string, unknown> | undefined;
  const weather = tiles.weather as Record<string, unknown> | undefined;
  const stocks = tiles.stocks as Record<string, unknown> | undefined;
  const news = tiles.news as Record<string, unknown> | undefined;
  const sports = tiles.sports as Record<string, unknown> | undefined;
  const obsidian = tiles.obsidian as Record<string, unknown> | undefined;
  const briefing = tiles.briefing as Record<string, unknown> | undefined;
  const calendar = tiles.calendar as Record<string, unknown> | undefined;
  if (
    !crypto ||
    !weather ||
    !stocks ||
    !news ||
    !sports ||
    !obsidian ||
    !briefing ||
    !calendar
  ) {
    return false;
  }
  return (
    typeof crypto.enabled === "boolean" &&
    Array.isArray(crypto.coins) &&
    typeof weather.enabled === "boolean" &&
    typeof weather.city === "string" &&
    (weather.units === "imperial" || weather.units === "metric") &&
    typeof stocks.enabled === "boolean" &&
    Array.isArray(stocks.tickers) &&
    typeof news.enabled === "boolean" &&
    Array.isArray(news.feeds) &&
    news.feeds.every(isNewsFeed) &&
    typeof news.limit === "number" &&
    typeof sports.enabled === "boolean" &&
    Array.isArray(sports.leagues) &&
    sports.leagues.every(isSportsLeague) &&
    typeof obsidian.enabled === "boolean" &&
    typeof obsidian.path === "string" &&
    typeof briefing.enabled === "boolean" &&
    typeof briefing.dailyFocus === "string" &&
    typeof calendar.enabled === "boolean"
  );
}

configRouter.get("/", async (_req, res) => {
  try {
    const config = await configStore.read();
    res.json(config);
  } catch (error) {
    console.error("config read error:", error);
    res.status(500).json({ error: "Failed to read dashboard config" });
  }
});

configRouter.put("/", async (req, res) => {
  try {
    if (!isDashboardConfig(req.body)) {
      res.status(400).json({ error: "Invalid dashboard config payload" });
      return;
    }
    if (req.body.layout.length === 0) {
      res.status(400).json({ error: "Layout cannot be empty" });
      return;
    }
    await configStore.write(req.body);
    cache.clear();
    res.json(req.body);
  } catch (error) {
    console.error("config write error:", error);
    res.status(500).json({ error: "Failed to save dashboard config" });
  }
});
