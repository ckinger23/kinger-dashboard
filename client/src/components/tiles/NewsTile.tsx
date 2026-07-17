import { useTileData } from "../../hooks/useTileData";
import { TileWrapper } from "../TileWrapper";

type NewsResponse = {
  updatedAt: number;
  items: Array<{
    title: string;
    link: string;
    source: string;
    publishedAt: string | null;
  }>;
};

function formatWhen(value: string | null): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function NewsTile({ index = 0 }: { index?: number }) {
  const { data, error, loading, refreshing } = useTileData<NewsResponse>(
    "/api/news",
    15 * 60_000,
  );

  return (
    <TileWrapper
      title="Headlines"
      subtitle="RSS · no API key"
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
        <p className="text-sm text-[var(--muted)]">Loading feeds…</p>
      ) : null}

      {error && !data ? (
        <p className="text-sm text-[var(--down)]">{error}</p>
      ) : null}

      {error && data ? (
        <p className="mb-2 text-xs text-[var(--down)]">Stale · {error}</p>
      ) : null}

      <ul className="space-y-3">
        {data?.items.map((item) => (
          <li
            key={`${item.source}-${item.link}`}
            className="border-b border-[color-mix(in_srgb,var(--ink)_8%,transparent)] pb-2 last:border-0"
          >
            <a
              href={item.link}
              target="_blank"
              rel="noreferrer"
              className="text-[13px] font-medium leading-snug text-[var(--ink)] underline-offset-2 hover:underline"
            >
              {item.title}
            </a>
            <div className="mt-1 flex flex-wrap gap-x-2 text-[11px] text-[var(--muted)]">
              <span className="mono uppercase tracking-wider">{item.source}</span>
              {item.publishedAt ? (
                <span>{formatWhen(item.publishedAt)}</span>
              ) : null}
            </div>
          </li>
        ))}
      </ul>

      {data && data.items.length === 0 ? (
        <p className="text-sm text-[var(--muted)]">No headlines returned.</p>
      ) : null}
    </TileWrapper>
  );
}
