import { useTileData } from "../../hooks/useTileData";
import { TileWrapper } from "../TileWrapper";

type ObsidianResponse = {
  updatedAt: number;
  path: string;
  available: boolean;
  tasks: Array<{
    text: string;
    status: string;
    note: string | null;
    line: number | null;
  }>;
};

export function ObsidianTile({ index = 0 }: { index?: number }) {
  const { data, error, loading, refreshing } = useTileData<ObsidianResponse>(
    "/api/obsidian/tasks",
    5 * 60_000,
  );

  return (
    <TileWrapper
      title="Projects"
      subtitle={data?.path ? `Obsidian · ${data.path}` : "Obsidian CLI"}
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
        <p className="text-sm text-[var(--muted)]">Loading tasks…</p>
      ) : null}

      {error && !data ? (
        <div className="space-y-2">
          <p className="text-sm text-[var(--down)]">{error}</p>
          <p className="text-[11px] text-[var(--muted)]">
            Open Obsidian yourself first. This tile only reads from an
            already-running app (cached ~5 min) so it won&apos;t keep launching
            windows.
          </p>
        </div>
      ) : null}

      {error && data ? (
        <p className="mb-2 text-xs text-[var(--down)]">Stale · {error}</p>
      ) : null}

      <ul className="space-y-3">
        {data?.tasks.map((task, taskIndex) => (
          <li
            key={`${task.note ?? "task"}-${task.line ?? taskIndex}-${task.text}`}
            className="border-b border-[color-mix(in_srgb,var(--ink)_8%,transparent)] pb-2 last:border-0"
          >
            <p className="text-[13px] leading-snug">{task.text}</p>
            {task.note ? (
              <p className="mt-1 mono text-[10px] tracking-wide text-[var(--muted)] uppercase">
                {task.note}
              </p>
            ) : null}
          </li>
        ))}
      </ul>

      {data && data.tasks.length === 0 ? (
        <p className="text-sm text-[var(--muted)]">
          No open tasks in {data.path}/.
        </p>
      ) : null}
    </TileWrapper>
  );
}
