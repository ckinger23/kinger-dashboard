import { useEffect, useMemo, useState } from "react";
import {
  useDashboardStore,
  type DashboardConfig,
  type SportsLeague,
} from "../store/dashboardStore";

const LEAGUE_PRESETS: SportsLeague[] = [
  { label: "NBA", sport: "basketball", league: "nba" },
  { label: "NFL", sport: "football", league: "nfl" },
  { label: "MLB", sport: "baseball", league: "mlb" },
  { label: "NHL", sport: "hockey", league: "nhl" },
  { label: "EPL", sport: "soccer", league: "eng.1" },
];

type SettingsPanelProps = {
  open: boolean;
  onClose: () => void;
};

function listToCsv(values: string[]): string {
  return values.join(", ");
}

function csvToList(value: string): string[] {
  return value
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
}

function feedsToText(feeds: Array<{ name: string; url: string }>): string {
  return feeds.map((feed) => `${feed.name} | ${feed.url}`).join("\n");
}

function textToFeeds(value: string): Array<{ name: string; url: string }> {
  return value
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [name, url] = line.split("|").map((part) => part.trim());
      return {
        name: name || "Feed",
        url: url || name || "",
      };
    })
    .filter((feed) => feed.url.startsWith("http"));
}

export function SettingsPanel({ open, onClose }: SettingsPanelProps) {
  const config = useDashboardStore((state) => state.config);
  const saveConfig = useDashboardStore((state) => state.saveConfig);
  const [draft, setDraft] = useState<DashboardConfig | null>(null);
  const [coins, setCoins] = useState("");
  const [tickers, setTickers] = useState("");
  const [feedsText, setFeedsText] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!open || !config) return;
    setDraft(structuredClone(config));
    setCoins(listToCsv(config.tiles.crypto.coins));
    setTickers(listToCsv(config.tiles.stocks.tickers));
    setFeedsText(feedsToText(config.tiles.news.feeds));
    setError(null);
    setSaved(false);
  }, [open, config]);

  const selectedLeagueKeys = useMemo(() => {
    return new Set(
      (draft?.tiles.sports.leagues ?? []).map(
        (league) => `${league.sport}/${league.league}`,
      ),
    );
  }, [draft]);

  if (!open || !draft) return null;

  const updateTiles = <K extends keyof DashboardConfig["tiles"]>(
    key: K,
    value: DashboardConfig["tiles"][K],
  ) => {
    setDraft({
      ...draft,
      tiles: {
        ...draft.tiles,
        [key]: value,
      },
    });
    setSaved(false);
  };

  const toggleLeague = (league: SportsLeague) => {
    const key = `${league.sport}/${league.league}`;
    const current = draft.tiles.sports.leagues;
    const next = selectedLeagueKeys.has(key)
      ? current.filter((item) => `${item.sport}/${item.league}` !== key)
      : [...current, league];
    updateTiles("sports", {
      ...draft.tiles.sports,
      leagues: next,
    });
  };

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    try {
      const next: DashboardConfig = {
        ...draft,
        tiles: {
          ...draft.tiles,
          crypto: {
            ...draft.tiles.crypto,
            coins: csvToList(coins).map((coin) => coin.toLowerCase()),
          },
          stocks: {
            ...draft.tiles.stocks,
            tickers: csvToList(tickers).map((ticker) => ticker.toUpperCase()),
          },
          news: {
            ...draft.tiles.news,
            feeds: textToFeeds(feedsText),
          },
        },
      };

      if (next.tiles.crypto.coins.length === 0) {
        throw new Error("Add at least one crypto coin id");
      }
      if (next.tiles.stocks.tickers.length === 0) {
        throw new Error("Add at least one stock ticker");
      }
      if (next.tiles.news.feeds.length === 0) {
        throw new Error("Add at least one RSS feed (name | url)");
      }
      if (next.tiles.sports.leagues.length === 0) {
        throw new Error("Select at least one sports league");
      }
      if (!next.tiles.obsidian.path.trim()) {
        throw new Error("Obsidian folder path is required");
      }

      await saveConfig(next);
      setSaved(true);
    } catch (saveError) {
      setError(
        saveError instanceof Error ? saveError.message : "Failed to save",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-end bg-[rgba(18,17,15,0.55)] p-4 sm:p-6">
      <button
        type="button"
        className="absolute inset-0 cursor-default"
        aria-label="Close settings"
        onClick={onClose}
      />
      <aside className="relative z-10 flex max-h-[calc(100vh-2rem)] w-full max-w-md flex-col overflow-hidden rounded-sm border border-[var(--line)] bg-[var(--paper)] text-[var(--ink)] shadow-[0_24px_80px_rgba(0,0,0,0.45)]">
        <div className="flex items-center justify-between border-b border-[color-mix(in_srgb,var(--ink)_12%,transparent)] px-5 py-4">
          <div>
            <p className="mono text-[10px] tracking-[0.18em] text-[var(--muted)] uppercase">
              Configure
            </p>
            <h2 className="text-lg font-semibold tracking-tight">Tile settings</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="mono text-[11px] tracking-wider text-[var(--muted)] uppercase hover:text-[var(--ink)]"
          >
            Close
          </button>
        </div>

        <div className="space-y-5 overflow-y-auto px-5 py-4 text-sm">
          <section className="space-y-2">
            <h3 className="text-[11px] font-semibold tracking-[0.16em] uppercase">
              Morning briefing
            </h3>
            <label className="block text-[11px] text-[var(--muted)]">
              Today&apos;s focus
              <input
                value={draft.tiles.briefing.dailyFocus}
                onChange={(event) =>
                  updateTiles("briefing", {
                    ...draft.tiles.briefing,
                    dailyFocus: event.target.value,
                  })
                }
                placeholder="The one thing that matters today"
                className="mt-1 w-full rounded-sm border border-[color-mix(in_srgb,var(--ink)_18%,transparent)] bg-transparent px-3 py-2 outline-none focus:border-[var(--amber)]"
              />
            </label>
          </section>

          <section className="space-y-2">
            <h3 className="text-[11px] font-semibold tracking-[0.16em] uppercase">
              Crypto
            </h3>
            <label className="block text-[11px] text-[var(--muted)]">
              CoinGecko ids (comma-separated)
              <input
                value={coins}
                onChange={(event) => setCoins(event.target.value)}
                className="mt-1 w-full rounded-sm border border-[color-mix(in_srgb,var(--ink)_18%,transparent)] bg-transparent px-3 py-2 mono text-[12px] outline-none focus:border-[var(--amber)]"
              />
            </label>
          </section>

          <section className="space-y-2">
            <h3 className="text-[11px] font-semibold tracking-[0.16em] uppercase">
              Weather
            </h3>
            <label className="block text-[11px] text-[var(--muted)]">
              City
              <input
                value={draft.tiles.weather.city}
                onChange={(event) =>
                  updateTiles("weather", {
                    ...draft.tiles.weather,
                    city: event.target.value,
                  })
                }
                className="mt-1 w-full rounded-sm border border-[color-mix(in_srgb,var(--ink)_18%,transparent)] bg-transparent px-3 py-2 outline-none focus:border-[var(--amber)]"
              />
            </label>
            <label className="block text-[11px] text-[var(--muted)]">
              Units
              <select
                value={draft.tiles.weather.units}
                onChange={(event) =>
                  updateTiles("weather", {
                    ...draft.tiles.weather,
                    units: event.target.value as "imperial" | "metric",
                  })
                }
                className="mt-1 w-full rounded-sm border border-[color-mix(in_srgb,var(--ink)_18%,transparent)] bg-transparent px-3 py-2 outline-none focus:border-[var(--amber)]"
              >
                <option value="imperial">Imperial (°F)</option>
                <option value="metric">Metric (°C)</option>
              </select>
            </label>
          </section>

          <section className="space-y-2">
            <h3 className="text-[11px] font-semibold tracking-[0.16em] uppercase">
              Stocks
            </h3>
            <label className="block text-[11px] text-[var(--muted)]">
              Tickers (comma-separated)
              <input
                value={tickers}
                onChange={(event) => setTickers(event.target.value)}
                className="mt-1 w-full rounded-sm border border-[color-mix(in_srgb,var(--ink)_18%,transparent)] bg-transparent px-3 py-2 mono text-[12px] outline-none focus:border-[var(--amber)]"
              />
            </label>
          </section>

          <section className="space-y-2">
            <h3 className="text-[11px] font-semibold tracking-[0.16em] uppercase">
              News RSS
            </h3>
            <label className="block text-[11px] text-[var(--muted)]">
              One feed per line: Name | https://…
              <textarea
                value={feedsText}
                onChange={(event) => setFeedsText(event.target.value)}
                rows={4}
                className="mt-1 w-full rounded-sm border border-[color-mix(in_srgb,var(--ink)_18%,transparent)] bg-transparent px-3 py-2 mono text-[11px] outline-none focus:border-[var(--amber)]"
              />
            </label>
            <label className="block text-[11px] text-[var(--muted)]">
              Headline limit
              <input
                type="number"
                min={1}
                max={30}
                value={draft.tiles.news.limit}
                onChange={(event) =>
                  updateTiles("news", {
                    ...draft.tiles.news,
                    limit: Number(event.target.value) || 10,
                  })
                }
                className="mt-1 w-full rounded-sm border border-[color-mix(in_srgb,var(--ink)_18%,transparent)] bg-transparent px-3 py-2 mono outline-none focus:border-[var(--amber)]"
              />
            </label>
          </section>

          <section className="space-y-2">
            <h3 className="text-[11px] font-semibold tracking-[0.16em] uppercase">
              Sports
            </h3>
            <div className="flex flex-wrap gap-2">
              {LEAGUE_PRESETS.map((league) => {
                const key = `${league.sport}/${league.league}`;
                const active = selectedLeagueKeys.has(key);
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => toggleLeague(league)}
                    className={`mono rounded-sm border px-2.5 py-1 text-[11px] tracking-wider uppercase ${
                      active
                        ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--paper)]"
                        : "border-[color-mix(in_srgb,var(--ink)_18%,transparent)] text-[var(--muted)]"
                    }`}
                  >
                    {league.label}
                  </button>
                );
              })}
            </div>
          </section>

          <section className="space-y-2">
            <h3 className="text-[11px] font-semibold tracking-[0.16em] uppercase">
              Obsidian projects
            </h3>
            <label className="block text-[11px] text-[var(--muted)]">
              Vault folder path
              <input
                value={draft.tiles.obsidian.path}
                onChange={(event) =>
                  updateTiles("obsidian", {
                    ...draft.tiles.obsidian,
                    path: event.target.value,
                  })
                }
                className="mt-1 w-full rounded-sm border border-[color-mix(in_srgb,var(--ink)_18%,transparent)] bg-transparent px-3 py-2 mono text-[12px] outline-none focus:border-[var(--amber)]"
              />
            </label>
          </section>
        </div>

        <div className="border-t border-[color-mix(in_srgb,var(--ink)_12%,transparent)] px-5 py-4">
          {error ? (
            <p className="mb-2 text-xs text-[var(--down)]">{error}</p>
          ) : null}
          {saved ? (
            <p className="mb-2 text-xs text-[var(--up)]">Saved. Tiles will refresh.</p>
          ) : null}
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSave()}
            className="w-full rounded-sm bg-[var(--ink)] px-4 py-2.5 text-[12px] font-semibold tracking-[0.14em] text-[var(--paper)] uppercase disabled:opacity-60"
          >
            {saving ? "Saving…" : "Save settings"}
          </button>
        </div>
      </aside>
    </div>
  );
}
