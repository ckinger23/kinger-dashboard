import { Router } from "express";
import Parser from "rss-parser";
import { cache } from "../lib/cache.js";
import { configStore } from "../lib/configStore.js";

const NEWS_TTL_MS = 15 * 60_000;
const parser = new Parser({
  timeout: 12_000,
  headers: {
    "User-Agent": "kinger-dash/0.1 (+local dashboard)",
  },
});

type NewsItem = {
  title: string;
  link: string;
  source: string;
  publishedAt: string | null;
};

export const newsRouter = Router();

newsRouter.get("/", async (_req, res) => {
  try {
    const config = await configStore.read();
    const { feeds, limit } = config.tiles.news;
    const cacheKey = `news:${feeds.map((f) => f.url).join("|")}:${limit}`;
    const cached = cache.get<{
      updatedAt: number;
      items: NewsItem[];
    }>(cacheKey);

    if (cached) {
      res.json({ ...cached, fromCache: true });
      return;
    }

    const results = await Promise.all(
      feeds.map(async (feed) => {
        try {
          const parsed = await parser.parseURL(feed.url);
          return (parsed.items ?? []).map((item) => ({
            title: item.title?.trim() || "Untitled",
            link: item.link?.trim() || "",
            source: feed.name,
            publishedAt: item.isoDate ?? item.pubDate ?? null,
          }));
        } catch (error) {
          console.error(`RSS feed failed (${feed.name}):`, error);
          return [] as NewsItem[];
        }
      }),
    );

    const items = results
      .flat()
      .filter((item) => item.link.length > 0)
      .sort((a, b) => {
        const aTime = a.publishedAt ? Date.parse(a.publishedAt) : 0;
        const bTime = b.publishedAt ? Date.parse(b.publishedAt) : 0;
        return bTime - aTime;
      })
      .slice(0, limit);

    const payload = {
      updatedAt: Date.now(),
      items,
    };
    cache.set(cacheKey, payload, NEWS_TTL_MS);
    res.json({ ...payload, fromCache: false });
  } catch (error) {
    console.error("news route error:", error);
    res.status(500).json({ error: "Failed to fetch news feeds" });
  }
});
