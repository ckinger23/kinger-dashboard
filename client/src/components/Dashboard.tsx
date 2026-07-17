import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactElement,
} from "react";
import GridLayout, {
  type Layout,
  WidthProvider,
} from "react-grid-layout";
import {
  useDashboardStore,
  type LayoutItem,
} from "../store/dashboardStore";
import { SettingsPanel } from "./SettingsPanel";
import { CalendarTile } from "./tiles/CalendarTile";
import { CryptoTile } from "./tiles/CryptoTile";
import { MorningBriefingTile } from "./tiles/MorningBriefingTile";
import { NewsTile } from "./tiles/NewsTile";
import { ObsidianTile } from "./tiles/ObsidianTile";
import { SportsTile } from "./tiles/SportsTile";
import { StocksTile } from "./tiles/StocksTile";
import { WeatherTile } from "./tiles/WeatherTile";

const ResponsiveGrid = WidthProvider(GridLayout);

const TILE_RENDERERS: Record<
  string,
  (props: { index: number }) => ReactElement
> = {
  crypto: CryptoTile,
  weather: WeatherTile,
  stocks: StocksTile,
  news: NewsTile,
  sports: SportsTile,
  obsidian: ObsidianTile,
  briefing: MorningBriefingTile,
  calendar: CalendarTile,
};

const DEFAULT_LAYOUT: LayoutItem[] = [
  { i: "crypto", x: 0, y: 0, w: 4, h: 3, minW: 3, minH: 2 },
  { i: "weather", x: 4, y: 0, w: 3, h: 3, minW: 2, minH: 2 },
  { i: "stocks", x: 7, y: 0, w: 5, h: 3, minW: 3, minH: 2 },
  { i: "news", x: 0, y: 3, w: 6, h: 4, minW: 4, minH: 3 },
  { i: "sports", x: 6, y: 3, w: 6, h: 4, minW: 4, minH: 3 },
  { i: "obsidian", x: 0, y: 7, w: 6, h: 4, minW: 3, minH: 3 },
  { i: "briefing", x: 0, y: 11, w: 12, h: 3, minW: 6, minH: 3 },
  { i: "calendar", x: 0, y: 14, w: 6, h: 4, minW: 4, minH: 3 },
];

function toGridLayout(items: LayoutItem[]): Layout[] {
  return items.map((item) => ({
    i: item.i,
    x: item.x,
    y: item.y,
    w: item.w,
    h: item.h,
    minW: item.minW,
    minH: item.minH,
  }));
}

function fromGridLayout(layout: Layout[]): LayoutItem[] {
  return layout.map((item) => ({
    i: item.i,
    x: item.x,
    y: item.y,
    w: item.w,
    h: item.h,
    minW: item.minW,
    minH: item.minH,
  }));
}

function layoutsEqual(a: Layout[], b: Layout[]): boolean {
  if (a.length !== b.length) return false;
  return a.every((item, index) => {
    const other = b[index];
    return (
      other != null &&
      item.i === other.i &&
      item.x === other.x &&
      item.y === other.y &&
      item.w === other.w &&
      item.h === other.h
    );
  });
}

function resolveLayout(items: LayoutItem[] | undefined): LayoutItem[] {
  if (!items || items.length === 0) return DEFAULT_LAYOUT;
  let next = items;
  if (next.some((item) => item.i === "briefing")) {
    next = next.map((item) =>
      item.i === "briefing" && (item.w < 6 || item.h < 3)
        ? { ...item, w: 12, h: 3, minW: 6, minH: 3 }
        : item,
    );
  } else {
    const y = next.reduce(
      (lowest, item) => Math.max(lowest, item.y + item.h),
      0,
    );
    next = [
      ...next,
      { i: "briefing", x: 0, y, w: 12, h: 3, minW: 6, minH: 3 },
    ];
  }

  if (next.some((item) => item.i === "calendar")) {
    next = next.map((item) =>
      item.i === "calendar" && (item.w < 4 || item.h < 3)
        ? { ...item, w: 6, h: 4, minW: 4, minH: 3 }
        : item,
    );
  } else {
    const y = next.reduce(
      (lowest, item) => Math.max(lowest, item.y + item.h),
      0,
    );
    next = [
      ...next,
      { i: "calendar", x: 0, y, w: 6, h: 4, minW: 4, minH: 3 },
    ];
  }

  return next;
}

export function Dashboard() {
  const { config, loading, error, loadConfig, setLayout } =
    useDashboardStore();
  const persistTimer = useRef<number | null>(null);
  const [layout, setLocalLayout] = useState<Layout[]>([]);
  const [layoutReady, setLayoutReady] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const healingRef = useRef(false);

  useEffect(() => {
    void loadConfig();
  }, [loadConfig]);

  useEffect(() => {
    if (!config) return;
    const resolved = resolveLayout(config.layout);
    const next = toGridLayout(resolved);
    setLocalLayout((prev) => (layoutsEqual(prev, next) ? prev : next));
    setLayoutReady(true);

    // Heal persisted empty layouts so tiles come back after a bad save.
    if (
      (config.layout.length === 0 ||
        !config.layout.some((item) => item.i === "briefing") ||
        !config.layout.some((item) => item.i === "calendar") ||
        config.layout.some(
          (item) => item.i === "briefing" && (item.w < 6 || item.h < 3),
        ) ||
        config.layout.some(
          (item) => item.i === "calendar" && (item.w < 4 || item.h < 3),
        )) &&
      !healingRef.current
    ) {
      healingRef.current = true;
      void setLayout(resolved).finally(() => {
        healingRef.current = false;
      });
    }
  }, [config, setLayout]);

  const enabledTiles = useMemo(() => {
    if (!config) return [];
    const ids = resolveLayout(config.layout).map((item) => item.i);
    return ids.filter((id) => {
      const tile = config.tiles[id as keyof typeof config.tiles];
      return tile?.enabled !== false && id in TILE_RENDERERS;
    });
  }, [config]);

  const handleLayoutChange = useCallback(
    (next: Layout[]) => {
      // react-grid-layout can emit an empty layout during mount/remount races.
      // Never accept or persist that, or all tiles disappear.
      if (!layoutReady || next.length === 0) return;
      const normalized = toGridLayout(resolveLayout(fromGridLayout(next)));

      setLocalLayout((prev) =>
        layoutsEqual(prev, normalized) ? prev : normalized,
      );
      if (!config) return;
      if (persistTimer.current) window.clearTimeout(persistTimer.current);
      persistTimer.current = window.setTimeout(() => {
        void setLayout(fromGridLayout(normalized));
      }, 400);
    },
    [config, layoutReady, setLayout],
  );

  if (loading && !config) {
    return (
      <div className="flex min-h-screen items-center justify-center text-[var(--muted)]">
        Loading dashboard…
      </div>
    );
  }

  if (error && !config) {
    return (
      <div className="flex min-h-screen items-center justify-center px-6 text-center text-[var(--down)]">
        {error}
      </div>
    );
  }

  if (!config) return null;

  return (
    <div className="mx-auto min-h-screen max-w-[1400px] px-4 py-6 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-[var(--line)] pb-4">
        <div>
          <p className="mono text-[11px] tracking-[0.22em] text-[var(--amber)] uppercase">
            Local instrument
          </p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-[var(--paper)] sm:text-4xl">
            kinger-dash
          </h1>
        </div>
        <div className="flex flex-col items-end gap-3">
          <p className="max-w-sm text-right text-sm text-[var(--muted)]">
            Drag from a tile title bar. Resize from the bottom-right corner.
          </p>
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            className="mono rounded-sm border border-[var(--line)] px-3 py-1.5 text-[11px] tracking-[0.16em] text-[var(--paper)] uppercase transition-colors hover:border-[var(--amber)] hover:text-[var(--amber)]"
          >
            Settings
          </button>
        </div>
      </div>

      {layoutReady ? (
        <ResponsiveGrid
          className="layout"
          layout={layout}
          cols={12}
          rowHeight={72}
          margin={[16, 16]}
          containerPadding={[0, 0]}
          onLayoutChange={handleLayoutChange}
          draggableHandle=".tile-drag-handle"
          isDraggable
          isResizable
          compactType="vertical"
          useCSSTransforms
        >
          {enabledTiles.map((id, index) => {
            const Renderer = TILE_RENDERERS[id];
            if (!Renderer) return null;
            return (
              <div key={id} className="dashboard-grid-item">
                <Renderer index={index} />
              </div>
            );
          })}
        </ResponsiveGrid>
      ) : null}

      <SettingsPanel open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </div>
  );
}
