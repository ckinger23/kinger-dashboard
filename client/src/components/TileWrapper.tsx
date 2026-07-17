import type { ReactNode } from "react";

type TileWrapperProps = {
  title: string;
  subtitle?: string;
  index?: number;
  children: ReactNode;
  footer?: ReactNode;
};

export function TileWrapper({
  title,
  subtitle,
  index = 0,
  children,
  footer,
}: TileWrapperProps) {
  return (
    <article
      className="tile-enter flex h-full flex-col overflow-hidden rounded-sm border border-[var(--line)] bg-[color-mix(in_srgb,var(--paper)_92%,transparent)] text-[var(--ink)] shadow-[0_12px_40px_rgba(0,0,0,0.28)] transition-[box-shadow] duration-200 hover:shadow-[0_16px_48px_rgba(0,0,0,0.34)]"
      style={{ animationDelay: `${index * 70}ms` }}
    >
      <div className="tile-drag-handle flex cursor-grab select-none items-baseline justify-between gap-3 border-b border-[color-mix(in_srgb,var(--ink)_12%,transparent)] px-4 py-3 active:cursor-grabbing">
        <div>
          <h2 className="text-[11px] font-semibold tracking-[0.18em] text-[var(--ink)] uppercase">
            {title}
          </h2>
          {subtitle ? (
            <p className="mt-0.5 text-[11px] text-[color-mix(in_srgb,var(--ink)_55%,transparent)]">
              {subtitle}
            </p>
          ) : null}
        </div>
        <span className="mono text-[10px] tracking-wider text-[var(--muted)]">
          DRAG
        </span>
      </div>
      <div className="min-h-0 flex-1 overflow-auto px-4 py-3">{children}</div>
      {footer ? (
        <footer className="border-t border-[color-mix(in_srgb,var(--ink)_10%,transparent)] px-4 py-2 text-[10px] text-[var(--muted)]">
          {footer}
        </footer>
      ) : null}
    </article>
  );
}
