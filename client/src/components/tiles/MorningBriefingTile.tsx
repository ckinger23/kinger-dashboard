import { useEffect, useMemo, useState } from "react";
import { apiGet } from "../../lib/api";
import { useDashboardStore } from "../../store/dashboardStore";
import { TileWrapper } from "../TileWrapper";

const REFRESH_MS = 15 * 60_000;

type WeatherResponse = {
  city: string;
  temp: number;
  description: string;
};

type NewsResponse = {
  items: Array<{
    title: string;
    link: string;
    source: string;
  }>;
};

type SportsResponse = {
  games: Array<{
    id: string;
    league: string;
    status: string;
    state: string;
    home: { name: string; score: string | null };
    away: { name: string; score: string | null };
  }>;
};

type CalendarResponse = {
  events: Array<{
    id: string;
    title: string;
    start: string;
    end: string;
    allDay: boolean;
    calendar: string;
  }>;
};

type BriefingData = {
  weather: WeatherResponse | null;
  headline: NewsResponse["items"][number] | null;
  game: SportsResponse["games"][number] | null;
  nextEvent: CalendarResponse["events"][number] | null;
  updatedAt: number;
};

function greetingForHour(hour: number): string {
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

function scoreLine(game: SportsResponse["games"][number]): string {
  if (game.away.score === null || game.home.score === null) {
    return `${game.away.name} @ ${game.home.name}`;
  }
  return `${game.away.name} ${game.away.score} — ${game.home.score} ${game.home.name}`;
}

function isToday(value: string): boolean {
  const date = new Date(value);
  const today = new Date();
  return (
    date.getFullYear() === today.getFullYear() &&
    date.getMonth() === today.getMonth() &&
    date.getDate() === today.getDate()
  );
}

function nextEventToday(
  events: CalendarResponse["events"],
): CalendarResponse["events"][number] | null {
  const now = Date.now();
  return (
    events.find(
      (event) => isToday(event.start) && Date.parse(event.end) >= now,
    ) ?? null
  );
}

function eventTime(event: CalendarResponse["events"][number]): string {
  if (event.allDay) return "All day";
  return new Date(event.start).toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
  });
}

export function MorningBriefingTile({ index = 0 }: { index?: number }) {
  const dailyFocus = useDashboardStore(
    (state) => state.config?.tiles.briefing.dailyFocus ?? "",
  );
  const configRevision = useDashboardStore((state) => state.configRevision);
  const [data, setData] = useState<BriefingData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      const [weatherResult, newsResult, sportsResult, calendarResult] =
        await Promise.allSettled([
          apiGet<WeatherResponse>("/api/weather"),
          apiGet<NewsResponse>("/api/news"),
          apiGet<SportsResponse>("/api/sports"),
          apiGet<CalendarResponse>("/api/calendar"),
        ]);

      if (cancelled) return;
      setData({
        weather:
          weatherResult.status === "fulfilled" ? weatherResult.value : null,
        headline:
          newsResult.status === "fulfilled"
            ? (newsResult.value.items[0] ?? null)
            : null,
        game:
          sportsResult.status === "fulfilled"
            ? (sportsResult.value.games[0] ?? null)
            : null,
        nextEvent:
          calendarResult.status === "fulfilled"
            ? nextEventToday(calendarResult.value.events)
            : null,
        updatedAt: Date.now(),
      });
      setLoading(false);
    };

    void load();
    const interval = window.setInterval(() => void load(), REFRESH_MS);
    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, [configRevision]);

  const now = useMemo(() => new Date(), [data?.updatedAt]);
  const hasExternalData = Boolean(
    data?.weather || data?.headline || data?.game || data?.nextEvent,
  );

  return (
    <TileWrapper
      title="Morning Briefing"
      subtitle={now.toLocaleDateString(undefined, {
        weekday: "long",
        month: "long",
        day: "numeric",
      })}
      index={index}
      footer={
        data
          ? `Updated ${new Date(data.updatedAt).toLocaleTimeString()}`
          : undefined
      }
    >
      <div className="briefing-container h-full">
        <div className="briefing-grid grid min-h-full gap-4">
        <section className="briefing-section flex flex-col justify-between border-b border-[color-mix(in_srgb,var(--ink)_10%,transparent)] pb-3">
          <div>
            <p className="text-2xl font-semibold tracking-tight">
              {greetingForHour(now.getHours())}.
            </p>
            <p className="mt-1 text-[11px] tracking-[0.14em] text-[var(--muted)] uppercase">
              Today&apos;s focus
            </p>
          </div>
          <p className="mt-3 text-[15px] leading-snug">
            {dailyFocus.trim() || "Set your daily focus in Settings."}
          </p>
        </section>

        <section className="briefing-section space-y-3 border-b border-[color-mix(in_srgb,var(--ink)_10%,transparent)] pb-3">
          {loading ? (
            <p className="text-sm text-[var(--muted)]">Gathering your day…</p>
          ) : null}

          {data?.weather ? (
            <div>
              <p className="text-[10px] tracking-[0.14em] text-[var(--muted)] uppercase">
                {data.weather.city}
              </p>
              <p className="mono mt-1 text-2xl font-semibold">
                {Math.round(data.weather.temp)}°
              </p>
              <p className="text-xs capitalize text-[var(--muted)]">
                {data.weather.description}
              </p>
            </div>
          ) : null}

          {data?.nextEvent ? (
            <div>
              <p className="text-[10px] tracking-[0.14em] text-[var(--muted)] uppercase">
                Next · {eventTime(data.nextEvent)}
              </p>
              <p className="mt-1 text-xs font-medium">
                {data.nextEvent.title}
              </p>
            </div>
          ) : null}

          {data?.game ? (
            <div>
              <p className="text-[10px] tracking-[0.14em] text-[var(--muted)] uppercase">
                {data.game.league} · {data.game.status}
              </p>
              <p className="mono mt-1 text-xs font-medium">
                {scoreLine(data.game)}
              </p>
            </div>
          ) : null}
        </section>

        <section>
          <p className="text-[10px] tracking-[0.14em] text-[var(--muted)] uppercase">
            Top headline
          </p>
          {data?.headline ? (
            <a
              href={data.headline.link}
              target="_blank"
              rel="noreferrer"
              className="mt-2 block text-[13px] font-medium leading-snug underline-offset-2 hover:underline"
            >
              {data.headline.title}
              <span className="mt-2 block mono text-[10px] tracking-wide text-[var(--muted)] uppercase">
                {data.headline.source}
              </span>
            </a>
          ) : !loading ? (
            <p className="mt-2 text-xs text-[var(--muted)]">
              No headline available.
            </p>
          ) : null}

          {!loading && !hasExternalData ? (
            <p className="mt-3 text-[11px] text-[var(--muted)]">
              External sources are unavailable; your focus is still saved.
            </p>
          ) : null}
        </section>
        </div>
      </div>
    </TileWrapper>
  );
}
