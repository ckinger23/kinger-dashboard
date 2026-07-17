import { useTileData } from "../../hooks/useTileData";
import { TileWrapper } from "../TileWrapper";

type SportsResponse = {
  updatedAt: number;
  games: Array<{
    id: string;
    league: string;
    name: string;
    status: string;
    state: string;
    home: { name: string; score: string | null };
    away: { name: string; score: string | null };
    date: string | null;
  }>;
};

function stateLabel(state: string): string {
  if (state === "in") return "LIVE";
  if (state === "post") return "FINAL";
  return "UPCOMING";
}

export function SportsTile({ index = 0 }: { index?: number }) {
  const { data, error, loading, refreshing } = useTileData<SportsResponse>(
    "/api/sports",
    60_000,
  );

  return (
    <TileWrapper
      title="Scores"
      subtitle="ESPN · unofficial"
      index={index}
      footer={
        refreshing
          ? "Refreshing…"
          : data
            ? `Updated ${new Date(data.updatedAt).toLocaleTimeString()}`
            : undefined
      }
    >
      {loading && !data ? (
        <p className="text-sm text-[var(--muted)]">Loading scores…</p>
      ) : null}

      {error && !data ? (
        <p className="text-sm text-[var(--down)]">{error}</p>
      ) : null}

      {error && data ? (
        <p className="mb-2 text-xs text-[var(--down)]">Stale · {error}</p>
      ) : null}

      <ul className="space-y-3">
        {data?.games.map((game) => (
          <li
            key={game.id}
            className="border-b border-[color-mix(in_srgb,var(--ink)_8%,transparent)] pb-2 last:border-0"
          >
            <div className="mb-1 flex items-center justify-between gap-2 text-[10px] tracking-wider uppercase text-[var(--muted)]">
              <span className="mono">{game.league}</span>
              <span
                className={
                  game.state === "in"
                    ? "text-[var(--down)]"
                    : game.state === "post"
                      ? "text-[var(--muted)]"
                      : "text-[var(--teal)]"
                }
              >
                {stateLabel(game.state)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <div className="mono text-sm font-semibold tracking-wide">
                {game.away.name}
                <span className="mx-1.5 text-[var(--muted)]">@</span>
                {game.home.name}
              </div>
              <div className="mono text-sm font-medium tabular-nums">
                {game.away.score ?? "—"}
                <span className="mx-1 text-[var(--muted)]">-</span>
                {game.home.score ?? "—"}
              </div>
            </div>
            <p className="mt-1 text-[11px] text-[color-mix(in_srgb,var(--ink)_55%,transparent)]">
              {game.status}
            </p>
          </li>
        ))}
      </ul>

      {data && data.games.length === 0 ? (
        <p className="text-sm text-[var(--muted)]">No games right now.</p>
      ) : null}
    </TileWrapper>
  );
}
