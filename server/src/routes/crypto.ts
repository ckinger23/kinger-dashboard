import { Router } from "express";
import { cache } from "../lib/cache.js";
import { configStore } from "../lib/configStore.js";

const CRYPTO_TTL_MS = 60_000;

type CoinGeckoPrice = {
  usd: number;
  usd_24h_change?: number;
};

export const cryptoRouter = Router();

cryptoRouter.get("/", async (_req, res) => {
  try {
    const config = await configStore.read();
    const coins = config.tiles.crypto.coins;
    const cacheKey = `crypto:${coins.join(",")}`;
    const cached = cache.get<{
      updatedAt: number;
      prices: Record<string, { usd: number; change24h: number | null }>;
    }>(cacheKey);

    if (cached) {
      res.json({ ...cached, stale: false, fromCache: true });
      return;
    }

    const ids = coins.map(encodeURIComponent).join(",");
    const url =
      `https://api.coingecko.com/api/v3/simple/price` +
      `?ids=${ids}&vs_currencies=usd&include_24hr_change=true`;

    const response = await fetch(url);
    if (!response.ok) {
      res.status(502).json({
        error: `CoinGecko request failed (${response.status})`,
      });
      return;
    }

    const data = (await response.json()) as Record<string, CoinGeckoPrice>;
    const prices: Record<string, { usd: number; change24h: number | null }> = {};
    for (const coin of coins) {
      const entry = data[coin];
      if (!entry) continue;
      prices[coin] = {
        usd: entry.usd,
        change24h:
          typeof entry.usd_24h_change === "number"
            ? entry.usd_24h_change
            : null,
      };
    }

    const payload = {
      updatedAt: Date.now(),
      prices,
    };
    cache.set(cacheKey, payload, CRYPTO_TTL_MS);
    res.json({ ...payload, stale: false, fromCache: false });
  } catch (error) {
    console.error("crypto route error:", error);
    res.status(500).json({ error: "Failed to fetch crypto prices" });
  }
});
