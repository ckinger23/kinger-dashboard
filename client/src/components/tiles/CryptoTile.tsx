import { useTileData } from "../../hooks/useTileData";
import { TileWrapper } from "../TileWrapper";

type CryptoResponse = {
  updatedAt: number;
  prices: Record<string, { usd: number; change24h: number | null }>;
  fromCache?: boolean;
};

function formatUsd(value: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: value >= 100 ? 0 : 2,
  }).format(value);
}

function formatChange(value: number | null): string {
  if (value === null) return "—";
  const sign = value > 0 ? "+" : "";
  return `${sign}${value.toFixed(2)}%`;
}

export function CryptoTile({ index = 0 }: { index?: number }) {
  const { data, error, loading, refreshing } = useTileData<CryptoResponse>(
    "/api/crypto",
    60_000,
  );

  const entries = data ? Object.entries(data.prices) : [];

  return (
    <TileWrapper
      title="Crypto"
      subtitle="CoinGecko · live"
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
        <p className="text-sm text-[var(--muted)]">Loading prices…</p>
      ) : null}

      {error && !data ? (
        <p className="text-sm text-[var(--down)]">{error}</p>
      ) : null}

      {error && data ? (
        <p className="mb-2 text-xs text-[var(--down)]">Stale · {error}</p>
      ) : null}

      <ul className="space-y-3">
        {entries.map(([coin, quote]) => {
          const up = (quote.change24h ?? 0) >= 0;
          return (
            <li
              key={coin}
              className="flex items-end justify-between gap-3 border-b border-[color-mix(in_srgb,var(--ink)_8%,transparent)] pb-2 last:border-0"
            >
              <div>
                <div className="text-[13px] font-semibold tracking-wide uppercase">
                  {coin}
                </div>
                <div className="mono text-lg font-medium tracking-tight">
                  {formatUsd(quote.usd)}
                </div>
              </div>
              <div
                className={`mono text-sm font-medium ${
                  up ? "text-[var(--up)]" : "text-[var(--down)]"
                }`}
              >
                {formatChange(quote.change24h)}
              </div>
            </li>
          );
        })}
      </ul>
    </TileWrapper>
  );
}
