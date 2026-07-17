import { useTileData } from "../../hooks/useTileData";
import { TileWrapper } from "../TileWrapper";

type WeatherResponse = {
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
};

export function WeatherTile({ index = 0 }: { index?: number }) {
  const { data, error, loading, refreshing } = useTileData<WeatherResponse>(
    "/api/weather",
    30 * 60_000,
  );

  return (
    <TileWrapper
      title="Weather"
      subtitle={data?.city ?? "OpenWeather"}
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
        <p className="text-sm text-[var(--muted)]">Loading weather…</p>
      ) : null}

      {error && !data ? (
        <p className="text-sm text-[var(--down)]">{error}</p>
      ) : null}

      {error && data ? (
        <p className="mb-2 text-xs text-[var(--down)]">Stale · {error}</p>
      ) : null}

      {data ? (
        <div className="flex h-full flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="mono text-4xl font-semibold tracking-tight">
                {Math.round(data.temp)}°
              </div>
              <div className="mt-1 text-sm capitalize text-[color-mix(in_srgb,var(--ink)_70%,transparent)]">
                {data.description}
              </div>
            </div>
            {data.icon ? (
              <img
                src={`https://openweathermap.org/img/wn/${data.icon}@2x.png`}
                alt={data.condition}
                className="h-14 w-14 -mt-2"
              />
            ) : null}
          </div>
          <dl className="grid grid-cols-3 gap-2 text-[11px]">
            <div>
              <dt className="text-[var(--muted)] uppercase tracking-wider">
                High
              </dt>
              <dd className="mono text-sm">{Math.round(data.tempMax)}°</dd>
            </div>
            <div>
              <dt className="text-[var(--muted)] uppercase tracking-wider">
                Low
              </dt>
              <dd className="mono text-sm">{Math.round(data.tempMin)}°</dd>
            </div>
            <div>
              <dt className="text-[var(--muted)] uppercase tracking-wider">
                Hum
              </dt>
              <dd className="mono text-sm">{data.humidity}%</dd>
            </div>
          </dl>
        </div>
      ) : null}
    </TileWrapper>
  );
}
