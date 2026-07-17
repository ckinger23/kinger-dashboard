import path from "node:path";
import { fileURLToPath } from "node:url";
import cors from "cors";
import dotenv from "dotenv";
import express from "express";
import { calendarRouter } from "./routes/calendar.js";
import { configRouter } from "./routes/config.js";
import { cryptoRouter } from "./routes/crypto.js";
import { newsRouter } from "./routes/news.js";
import { obsidianRouter } from "./routes/obsidian.js";
import { sportsRouter } from "./routes/sports.js";
import { stocksRouter } from "./routes/stocks.js";
import { weatherRouter } from "./routes/weather.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, "../../.env") });

const app = express();
const port = Number(process.env.PORT ?? 3001);
const corsOrigin = process.env.CORS_ORIGIN ?? "http://localhost:5173";

app.use(
  cors({
    origin: corsOrigin,
  }),
);
app.use(express.json({ limit: "1mb" }));

app.get("/api/health", (_req, res) => {
  res.json({ ok: true });
});

app.use("/api/calendar", calendarRouter);
app.use("/api/crypto", cryptoRouter);
app.use("/api/weather", weatherRouter);
app.use("/api/stocks", stocksRouter);
app.use("/api/news", newsRouter);
app.use("/api/sports", sportsRouter);
app.use("/api/obsidian", obsidianRouter);
app.use("/api/config", configRouter);

app.listen(port, () => {
  console.log(`kinger-dash server listening on http://localhost:${port}`);
});
