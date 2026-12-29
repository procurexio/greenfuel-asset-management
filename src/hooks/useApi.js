// src/hooks/useApi.js
"use client";

import { useCallback, useEffect, useState } from "react";
import { api, DATA_CHANGED } from "@/lib/client";

/** Loads one resource. Pass null to skip. `reload` refetches without clearing what is on screen. */
export function useApi(path) {
  const [state, setState] = useState({ path: null, data: null, error: null });
  const [version, setVersion] = useState(0);
  const reload = useCallback(() => setVersion((v) => v + 1), []);

  useEffect(() => {
    window.addEventListener(DATA_CHANGED, reload);
    return () => window.removeEventListener(DATA_CHANGED, reload);
  }, [reload]);

  useEffect(() => {
    if (!path) return;
    const controller = new AbortController();
    api(path, { signal: controller.signal })
      .then((data) => setState({ path, data, error: null }))
      .catch((error) => {
        if (error.name !== "AbortError") setState((s) => ({ path, data: s.path === path ? s.data : null, error }));
      });
    return () => controller.abort();
  }, [path, version]);

  const current = state.path === path;
  return {
    data: current ? state.data : null,
    error: current ? state.error : null,
    loading: Boolean(path) && !current,
    reload,
  };
}

/** A searchable, paginated list. Every list page uses it, so they all behave the same way. */
export function usePagedList(endpoint, { pageSize = 10, filters = {} } = {}) {
  const [input, setInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(pageSize);
  const [last, setLast] = useState(null);
  const extra = new URLSearchParams(filters).toString();

  useEffect(() => {
    if (input === search) return;
    const timer = setTimeout(() => {
      setSearch(input);
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [input, search]);

  const [seenExtra, setSeenExtra] = useState(extra);
  if (seenExtra !== extra) {
    setSeenExtra(extra);
    setPage(1);
  }

  const query = new URLSearchParams({ page, limit: size, search });
  const { data, error, loading, reload } = useApi(`${endpoint}?${query}${extra ? `&${extra}` : ""}`);

  // Keep the previous rows visible while the next page loads.
  if (data && data !== last) setLast(data);
  const shown = data ?? last;
  const total = shown?.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / size));

  // Removing the last row of the last page should step back, not show an empty page.
  useEffect(() => {
    if (data && page > pages) setPage(pages);
  }, [data, page, pages]);

  return {
    rows: shown?.data ?? [], total, page, pages, size, setPage,
    setSize: (value) => { setSize(value); setPage(1); },
    input, setInput, searching: Boolean(search),
    loading: loading && !shown, refreshing: loading && Boolean(shown), error, reload,
  };
}
