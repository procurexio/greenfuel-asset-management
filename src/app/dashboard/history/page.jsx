// src/app/dashboard/history/page.jsx
"use client";

import EventList from "@/components/EventList";
import { Card, EmptyState, ErrorState, Loading, PageHeader, Pagination, SearchInput } from "@/components/ui";
import { usePagedList } from "@/hooks/useApi";

export default function ActivityLogPage() {
  const list = usePagedList("/api/history");
  return (
    <>
      <PageHeader title="Activity log" description="Every recorded change to assets and software.">
        <SearchInput label="Search the log" value={list.input} onChange={list.setInput} />
      </PageHeader>
      <Card flush>
        {list.loading ? <Loading /> : list.error ? <ErrorState error={list.error} onRetry={list.reload} />
          : !list.rows.length ? <EmptyState title={list.searching ? "No matches" : "No activity yet"} />
          : (
            <div className={list.refreshing ? "opacity-60 transition-opacity" : "transition-opacity"}>
              <EventList events={list.rows.map((h) => ({ ...h, date: h.created_at }))} />
            </div>
          )}
        <Pagination list={list} />
      </Card>
    </>
  );
}
