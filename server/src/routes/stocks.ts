import { Router } from "express";
import { cache } from "../lib/cache.js";
import { configStore } from "../lib/configStore.js";

const STOCKS_TTL_MS = 5 * 60_000;

type PolygonSnapshotTicker = {
  ticker: string;
  day?: {
    c?: number;
    o?: number;
    h?: number;
    l?: number;
    v?: number;
  };
  prevDay?: {
    c?: number;
  };
  todaysChangePerc?: number;
  updated?: number;
};

type PolygonSnapshotResponse = {
  tickers?: PolygonSnapshotTicker[];
  status?: string;
  error?: string;
};

export const stocksRouter = Router();

stocksRouter.get("/", async (_req, res) => {
  const apiKey = process.env.POLYGON_API_KEY;
  if (!apiKey) {
    res.status(503).json({
      error: "POLYGON_API_KEY is not configured",
    });
    return;
  }

  try {
    const config = await configStore.read();
    const tickers = config.tiles.stocks.tickers.map((t) => t.toUpperCase());
    const cacheKey = `stocks:${tickers.join(",")}`;
    const cached = cache.get<{
      updatedAt: number;
      quotes: Array<{
        ticker: string;
        price: number | null;
        changePercent: number | null;
      }>;
    }>(cacheKey);

    if (cached) {
      res.json({ ...cached, stale: false, fromCache: true });
      return;
    }

    const url =
      `https://api.polygon.io/v2/snapshot/locale/us/markets/stocks/tickers` +
      `?tickers=${encodeURIComponent(tickers.join(","))}&apiKey=${apiKey}`;

    const response = await fetch(url);
    if (!response.ok) {
      const detail = await response.text();
      console.error("Polygon error:", detail);
      res.status(502).json({
        error: `Polygon request failed (${response.status})`,
      });
      return;
    }

    const data = (await response.json()) as PolygonSnapshotResponse;
    if (data.error) {
      res.status(502).json({ error: data.error });
      return;
    }

    const byTicker = new Map(
      (data.tickers ?? []).map((t) => [t.ticker, t] as const),
    );

    const quotes = tickers.map((ticker) => {
      const entry = byTicker.get(ticker);
      const price = entry?.day?.c ?? entry?.prevDay?.c ?? null;
      let changePercent =
        typeof entry?.todaysChangePerc === "number"
          ? entry.todaysChangePerc
          : null;

      if (
        changePercent === null &&
        entry?.day?.c != null &&
        entry?.prevDay?.c != null &&
        entry.prevDay.c !== 0
      ) {
        changePercent =
          ((entry.day.c - entry.prevDay.c) / entry.prevDay.c) * 100;
      }

      return { ticker, price, changePercent };
    });

    const payload = {
      updatedAt: Date.now(),
      quotes,
    };
    cache.set(cacheKey, payload, STOCKS_TTL_MS);
    res.json({ ...payload, stale: false, fromCache: false });
  } catch (error) {
    console.error("stocks route error:", error);
    res.status(500).json({ error: "Failed to fetch stock quotes" });
  }
});
