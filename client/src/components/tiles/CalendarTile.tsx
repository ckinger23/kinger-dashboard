import { useMemo } from "react";
import { useTileData } from "../../hooks/useTileData";
import { TileWrapper } from "../TileWrapper";

export type CalendarEvent = {
  id: string;
  title: string;
  start: string;
  end: string;
  allDay: boolean;
  calendar: string;
  calendarColor: string | null;
  location: string | null;
};

type CalendarResponse = {
  updatedAt: number;
  events: CalendarEvent[];
};

function dayKey(value: string): string {
  const date = new Date(value);
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

function dayLabel(value: string): string {
  const date = new Date(value);
  const today = new Date();
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  if (dayKey(value) === dayKey(today.toISOString())) return "Today";
  if (dayKey(value) === dayKey(tomorrow.toISOString())) return "Tomorrow";
  return date.toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

function eventTime(event: CalendarEvent): string {
  if (event.allDay) return "All day";
  return new Date(event.start).toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
  });
}

export function CalendarTile({ index = 0 }: { index?: number }) {
  const { data, error, loading, refreshing } = useTileData<CalendarResponse>(
    "/api/calendar",
    5 * 60_000,
  );

  const groups = useMemo(() => {
    const grouped = new Map<string, CalendarEvent[]>();
    for (const event of data?.events ?? []) {
      const key = dayKey(event.start);
      const current = grouped.get(key) ?? [];
      current.push(event);
      grouped.set(key, current);
    }
    return [...grouped.values()];
  }, [data]);

  return (
    <TileWrapper
      title="Calendar"
      subtitle="macOS · next 4 days"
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
        <p className="text-sm text-[var(--muted)]">Loading events…</p>
      ) : null}

      {error && !data ? (
        <div className="space-y-2">
          <p className="text-sm text-[var(--down)]">{error}</p>
          <p className="text-[11px] text-[var(--muted)]">
            Open Calendar yourself first. The dashboard never launches it.
          </p>
        </div>
      ) : null}

      {error && data ? (
        <p className="mb-2 text-xs text-[var(--down)]">Stale · {error}</p>
      ) : null}

      <div className="space-y-4">
        {groups.map((events) => {
          const first = events[0];
          if (!first) return null;
          return (
            <section key={dayKey(first.start)}>
              <h3 className="mono mb-2 text-[10px] tracking-[0.16em] text-[var(--muted)] uppercase">
                {dayLabel(first.start)}
              </h3>
              <ul className="space-y-2">
                {events.map((event) => (
                  <li
                    key={event.id}
                    className="border-b border-[color-mix(in_srgb,var(--ink)_8%,transparent)] pb-2 last:border-0"
                  >
                    <div className="flex items-start gap-3">
                      <time className="mono w-16 shrink-0 text-[11px] text-[var(--muted)]">
                        {eventTime(event)}
                      </time>
                      <div className="min-w-0">
                        <p className="text-[13px] font-medium leading-snug">
                          {event.title}
                        </p>
                        <p className="mt-0.5 text-[10px] tracking-wide text-[var(--muted)] uppercase">
                          {event.calendar}
                          {event.location ? ` · ${event.location}` : ""}
                        </p>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>

      {data && data.events.length === 0 ? (
        <p className="text-sm text-[var(--muted)]">
          No events in the next four days.
        </p>
      ) : null}
    </TileWrapper>
  );
}
