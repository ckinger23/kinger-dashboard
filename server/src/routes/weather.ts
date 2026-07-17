import { Router } from "express";
import { cache } from "../lib/cache.js";
import { configStore } from "../lib/configStore.js";

const WEATHER_TTL_MS = 30 * 60_000;

type OpenWeatherResponse = {
  name: string;
  weather: Array<{ main: string; description: string; icon: string }>;
  main: {
    temp: number;
    temp_min: number;
    temp_max: number;
    feels_like: number;
    humidity: number;
  };
};

export const weatherRouter = Router();

weatherRouter.get("/", async (_req, res) => {
  const apiKey = process.env.OPENWEATHER_API_KEY;
  if (!apiKey) {
    res.status(503).json({
      error: "OPENWEATHER_API_KEY is not configured",
    });
    return;
  }

  try {
    const config = await configStore.read();
    const { city, units } = config.tiles.weather;
    const cacheKey = `weather:${city}:${units}`;
    const cached = cache.get<{
      updatedAt: number;
      city: string;
      temp: number;
      feelsLike: number;
      tempMin: number;
      tempMax: number;
      humidity: number;
      condition: string;
      description: string;
      icon: string;
    }>(cacheKey);

    if (cached) {
      res.json({ ...cached, stale: false, fromCache: true });
      return;
    }

    const url =
      `https://api.openweathermap.org/data/2.5/weather` +
      `?q=${encodeURIComponent(city)}&appid=${apiKey}&units=${units}`;

    const response = await fetch(url);
    if (!response.ok) {
      const detail = await response.text();
      console.error("OpenWeather error:", detail);
      res.status(502).json({
        error: `OpenWeatherMap request failed (${response.status})`,
      });
      return;
    }

    const data = (await response.json()) as OpenWeatherResponse;
    const weather = data.weather[0];
    const payload = {
      updatedAt: Date.now(),
      city: data.name,
      temp: data.main.temp,
      feelsLike: data.main.feels_like,
      tempMin: data.main.temp_min,
      tempMax: data.main.temp_max,
      humidity: data.main.humidity,
      condition: weather?.main ?? "Unknown",
      description: weather?.description ?? "",
      icon: weather?.icon ?? "",
    };

    cache.set(cacheKey, payload, WEATHER_TTL_MS);
    res.json({ ...payload, stale: false, fromCache: false });
  } catch (error) {
    console.error("weather route error:", error);
    res.status(500).json({ error: "Failed to fetch weather" });
  }
});
