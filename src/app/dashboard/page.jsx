// src/app/dashboard/page.jsx
"use client";

import Link from "next/link";
import { ArrowRightLeft, ChevronRight, FilePlus2, Package, PackagePlus } from "lucide-react";
import EventList from "@/components/EventList";
import { FormButton } from "@/components/FormDialog";
import { useSession } from "@/components/SessionProvider";
import { Button, Card, EmptyState, ErrorState, Loading, Meter, PageHeader, Stat, StatRow } from "@/components/ui";
import { useApi } from "@/hooks/useApi";

const PARTS = [
  ["issuedAssets", "Issued", "bg-issued"],
  ["inStockAssets", "In stock", "bg-stock"],
  ["garbageAssets", "Garbage", "bg-garbage"],
];

function Distribution({ stats }) {
  const total = stats.totalAssets;
  if (!total) return <p className="text-sm text-muted">Register your first asset to see how the inventory is split.</p>;
  return (
    <>
      <div aria-hidden className="flex h-5 gap-0.5">
        {PARTS.map(([key, label, color]) => stats[key] > 0 && (
          <div key={key} title={`${label}: ${stats[key]}`} className={`${color} min-w-1 first:rounded-l last:rounded-r`} style={{ flexGrow: stats[key], flexBasis: 0 }} />
        ))}
      </div>
      <table className="mt-4 w-full text-sm">
        <caption className="sr-only">Assets by status</caption>
        <tbody>
          {PARTS.map(([key, label, color]) => (
            <tr key={key}>
              <th scope="row" className="py-1.5 text-left font-normal">
                <span aria-hidden className={`mr-2.5 inline-block size-2.5 rounded-sm ${color}`} />{label}
              </th>
              <td className="py-1.5 text-right font-medium tabular-nums">{stats[key]}</td>
              <td className="w-16 py-1.5 text-right text-muted tabular-nums">{Math.round((stats[key] / total) * 100)}%</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

export default function Dashboard() {
  const { user, can } = useSession();
  const stats = useApi("/api/dashboard/stats");
  const history = useApi(can("view_history") ? "/api/history?page=1&limit=8" : null);
  const seats = stats.data?.totalLicenses ? Math.round((stats.data.usedLicenses / stats.data.totalLicenses) * 100) : 0;

  return (
    <>
      <PageHeader title={user.first_name ? `Welcome back, ${user.first_name}` : "Dashboard"} description="Where your assets and licenses stand right now.">
        <FormButton href="/dashboard/transfer/new" icon={ArrowRightLeft}>Transfer</FormButton>
        <FormButton href="/dashboard/issues/new" icon={FilePlus2}>Issue asset</FormButton>
        <FormButton href="/dashboard/assets/new" icon={PackagePlus} variant="primary">Register asset</FormButton>
        {!can("manage_assets") && can("view_assets") && <Button href="/dashboard/assets" icon={Package} variant="primary">View assets</Button>}
      </PageHeader>

      {stats.error ? <Card><ErrorState error={stats.error} onRetry={stats.reload} /></Card> : !stats.data ? <Loading /> : (
        <>
          <StatRow>
            <Stat label="Total assets" value={stats.data.totalAssets} />
            <Stat label="Issued" tone="issued" value={stats.data.issuedAssets} />
            <Stat label="In stock" tone="stock" value={stats.data.inStockAssets} />
            <Stat label="Garbage" tone="garbage" value={stats.data.garbageAssets} />
          </StatRow>

          <div className={`grid items-start gap-6 ${can("view_history") ? "lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]" : "lg:grid-cols-2"}`}>
            <div className="contents lg:block lg:space-y-6">
              <Card title="Inventory by status"><Distribution stats={stats.data} /></Card>
              <Card title="Software licenses" action={can("view_software") && <Button size="sm" variant="ghost" href="/dashboard/software">View</Button>}>
                <p className="mb-2 flex justify-between text-sm">
                  <span>{stats.data.usedLicenses} of {stats.data.totalLicenses} seats used</span>
                  <span className="text-muted tabular-nums">{seats}%</span>
                </p>
                <Meter percent={seats} label="License seats used" />
                <p className="mt-3 text-sm text-muted">
                  {stats.data.highUsage > 0
                    ? `${stats.data.highUsage} of ${stats.data.totalSoftware} products are above 80% of their seats.`
                    : `${stats.data.totalSoftware} products, none close to their seat limit.`}
                </p>
              </Card>
            </div>

            {can("view_history") && (
              <Card title="Recent activity" flush action={<Link href="/dashboard/history" className="flex items-center rounded text-sm font-medium text-brand hover:text-brand-hover">Full log <ChevronRight size={16} aria-hidden /></Link>}>
                {history.error ? <ErrorState error={history.error} onRetry={history.reload} />
                  : !history.data ? <Loading />
                  : !history.data.data.length ? <EmptyState title="No activity yet" />
                  : <EventList compact events={history.data.data.map((h) => ({ ...h, date: h.created_at }))} />}
              </Card>
            )}
          </div>
        </>
      )}
    </>
  );
}
