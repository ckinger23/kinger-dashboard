import { useTileData } from "../../hooks/useTileData";
import { TileWrapper } from "../TileWrapper";

type StocksResponse = {
  updatedAt: number;
  quotes: Array<{
    ticker: string;
    price: number | null;
    changePercent: number | null;
  }>;
};

function formatPrice(value: number | null): string {
  if (value === null) return "—";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }).format(value);
}

function formatChange(value: number | null): string {
  if (value === null) return "—";
  const sign = value > 0 ? "+" : "";
  return `${sign}${value.toFixed(2)}%`;
}

export function StocksTile({ index = 0 }: { index?: number }) {
  const { data, error, loading, refreshing } = useTileData<StocksResponse>(
    "/api/stocks",
    5 * 60_000,
  );

  return (
    <TileWrapper
      title="Equities"
      subtitle="Polygon · delayed"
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
        <p className="text-sm text-[var(--muted)]">Loading quotes…</p>
      ) : null}

      {error && !data ? (
        <p className="text-sm text-[var(--down)]">{error}</p>
      ) : null}

      {error && data ? (
        <p className="mb-2 text-xs text-[var(--down)]">Stale · {error}</p>
      ) : null}

      <ul className="space-y-3">
        {data?.quotes.map((quote) => {
          const up = (quote.changePercent ?? 0) >= 0;
          return (
            <li
              key={quote.ticker}
              className="flex items-end justify-between gap-3 border-b border-[color-mix(in_srgb,var(--ink)_8%,transparent)] pb-2 last:border-0"
            >
              <div>
                <div className="mono text-[13px] font-semibold tracking-wide">
                  {quote.ticker}
                </div>
                <div className="mono text-lg font-medium tracking-tight">
                  {formatPrice(quote.price)}
                </div>
              </div>
              <div
                className={`mono text-sm font-medium ${
                  up ? "text-[var(--up)]" : "text-[var(--down)]"
                }`}
              >
                {formatChange(quote.changePercent)}
              </div>
            </li>
          );
        })}
      </ul>
    </TileWrapper>
  );
}
