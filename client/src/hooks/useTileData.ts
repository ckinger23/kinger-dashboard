import { useEffect, useState } from "react";
import { apiGet } from "../lib/api";
import { useDashboardStore } from "../store/dashboardStore";

type TileDataState<T> = {
  data: T | null;
  error: string | null;
  loading: boolean;
  refreshing: boolean;
};

export function useTileData<T>(path: string, refreshMs: number) {
  const configRevision = useDashboardStore((state) => state.configRevision);
  const [state, setState] = useState<TileDataState<T>>({
    data: null,
    error: null,
    loading: true,
    refreshing: false,
  });

  useEffect(() => {
    let cancelled = false;

    const load = async (isRefresh: boolean) => {
      if (!cancelled) {
        setState((prev) => ({
          ...prev,
          loading: !isRefresh && !prev.data,
          refreshing: isRefresh || Boolean(prev.data),
          error: isRefresh ? prev.error : null,
        }));
      }

      try {
        const data = await apiGet<T>(path);
        if (cancelled) return;
        setState({
          data,
          error: null,
          loading: false,
          refreshing: false,
        });
      } catch (error) {
        if (cancelled) return;
        setState((prev) => ({
          data: prev.data,
          error: error instanceof Error ? error.message : "Request failed",
          loading: false,
          refreshing: false,
        }));
      }
    };

    void load(false);
    const id = window.setInterval(() => {
      void load(true);
    }, refreshMs);

    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, [path, refreshMs, configRevision]);

  return state;
}
