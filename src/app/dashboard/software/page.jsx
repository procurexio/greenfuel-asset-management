// src/app/dashboard/software/page.jsx
"use client";

import Link from "next/link";
import { useState } from "react";
import { Eye, Monitor, Pencil, Plus, Trash2 } from "lucide-react";
import { FormButton } from "@/components/FormDialog";
import { ConfirmDialog } from "@/components/Modal";
import { useSession } from "@/components/SessionProvider";
import { useToast } from "@/components/Toast";
import { Alert, Button, Card, DataTable, Meter, PageHeader, Pagination, SearchInput, Stat, StatRow } from "@/components/ui";
import { useApi, usePagedList } from "@/hooks/useApi";
import { api, formatDate, usagePercent } from "@/lib/client";

export default function SoftwarePage() {
  const { can } = useSession();
  const toast = useToast();
  const manage = can("manage_software");
  const list = usePagedList("/api/software");
  const { data: stats } = useApi(can("view_dashboard") ? "/api/dashboard/stats" : null);
  const [removing, setRemoving] = useState(null);

  const columns = [
    {
      label: "Software",
      render: (s) => (
        <div className="min-w-44">
          <Link href={`/dashboard/software/${s.id}`} className="rounded font-medium hover:text-brand">{s.name}</Link>
          <p className="text-muted">{[s.vendor, s.version && `v${s.version}`].filter(Boolean).join(", ") || "—"}</p>
        </div>
      ),
    },
    {
      label: "License",
      render: (s) => (
        <div>
          <p className="capitalize">{s.license_type?.toLowerCase() || "—"}</p>
          {manage && s.license_key && <p className="font-mono text-[13px] break-all text-muted">{s.license_key}</p>}
        </div>
      ),
    },
    {
      label: "Seats",
      render: (s) => (
        <div className="w-36">
          <p className="mb-1.5 flex justify-between tabular-nums">{s.seats_used} of {s.seats_total}<span className="text-muted">{usagePercent(s)}%</span></p>
          <Meter percent={usagePercent(s)} label={`${s.name} seats used`} />
        </div>
      ),
    },
    { label: "Purchased", render: (s) => formatDate(s.purchase_date), className: "whitespace-nowrap text-muted" },
    { label: "Expires", render: (s) => formatDate(s.expiry_date), className: "whitespace-nowrap text-muted" },
    {
      label: "Actions",
      render: (s) => (
        <div className="flex justify-end gap-1">
          <Button size="sm" variant="ghost" icon={Eye} href={`/dashboard/software/${s.id}`}>View</Button>
          <Button size="sm" variant="ghost" icon={Monitor} href={`/dashboard/software/${s.id}/assets`}>Assets</Button>
          {manage && <Button size="sm" variant="ghost" icon={Pencil} href={`/dashboard/software/${s.id}?mode=edit`}>Edit</Button>}
          {manage && <Button size="sm" variant="dangerGhost" icon={Trash2} onClick={() => setRemoving(s)}>Delete</Button>}
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader title="Software inventory" description="Licenses, seats and where they are used.">
        <SearchInput label="Search software" value={list.input} onChange={list.setInput} />
        <FormButton href="/dashboard/software/new" variant="primary" icon={Plus}>Register software</FormButton>
      </PageHeader>
      {stats && (
        <StatRow>
          <Stat label="Products" value={stats.totalSoftware} />
          <Stat label="Total seats" value={stats.totalLicenses} />
          <Stat label="Seats used" value={stats.usedLicenses} />
          <Stat label="Above 80% used" value={stats.highUsage} />
        </StatRow>
      )}
      <Card flush>
        <DataTable list={list} columns={columns} empty="No software registered" emptyHint={manage ? "Register software to start tracking licenses." : undefined} />
        <Pagination list={list} />
      </Card>
      <ConfirmDialog open={Boolean(removing)} onClose={() => setRemoving(null)} title="Delete software" confirmLabel="Delete" busyLabel="Deleting…" danger icon={Trash2}
        onConfirm={async () => {
          await api(`/api/software/${removing.id}`, { method: "DELETE" });
          toast.success(`${removing.name} deleted`);
          setRemoving(null);
        }}>
        <p>Delete {removing?.name} from the inventory?</p>
        {removing?.seats_used > 0 && <Alert tone="warning">It is still assigned to {removing.seats_used} {removing.seats_used === 1 ? "asset" : "assets"}.</Alert>}
      </ConfirmDialog>
    </>
  );
}
