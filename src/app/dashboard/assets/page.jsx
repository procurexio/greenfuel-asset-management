// src/app/dashboard/assets/page.jsx
"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRightLeft, Download, Eye, Pencil, Plus, RotateCcw, Trash2, UserPlus } from "lucide-react";
import { FormButton } from "@/components/FormDialog";
import { ConfirmDialog } from "@/components/Modal";
import { useSession } from "@/components/SessionProvider";
import { useToast } from "@/components/Toast";
import { Alert, AssetTag, Button, Card, DataTable, Field, PageHeader, Pagination, SearchInput, StatusBadge } from "@/components/ui";
import { useApi, usePagedList } from "@/hooks/useApi";
import { api, downloadReport } from "@/lib/client";

const FILTERS = [
  ["ALL", "All", "totalAssets"],
  ["IN_STOCK", "In stock", "inStockAssets"],
  ["ISSUED", "Issued", "issuedAssets"],
  ["GARBAGE", "Garbage", "garbageAssets"],
];

export default function AssetsPage() {
  const { can, isAdmin } = useSession();
  const toast = useToast();
  const [status, setStatus] = useState("ALL");
  const list = usePagedList("/api/assets", { filters: { status } });
  const { data: stats } = useApi(can("view_dashboard") ? "/api/dashboard/stats" : null);
  const [dialog, setDialog] = useState(null); // { type: "return" | "garbage" | "delete", row }
  const [reason, setReason] = useState("");
  const [exporting, setExporting] = useState(false);

  const close = () => { setDialog(null); setReason(""); };
  const ask = (type, row) => setDialog({ type, row });
  const finish = async (request, message) => {
    await request;
    toast.success(message);
    close();
  };

  const exportAssets = async () => {
    setExporting(true);
    try { await downloadReport("assets"); } catch (err) { toast.error(err.message); }
    setExporting(false);
  };

  const actions = (row) => {
    const code = encodeURIComponent(row.asset_code);
    return (
      <div className="flex justify-end gap-1">
        <Button size="sm" variant="ghost" icon={Eye} href={`/dashboard/assets/${row.id}`}>View</Button>
        {row.status !== "GARBAGE" && can("manage_assets") && <Button size="sm" variant="ghost" icon={Pencil} href={`/dashboard/assets/${row.id}?mode=edit`}>Edit</Button>}
        {row.status === "IN_STOCK" && <FormButton size="sm" variant="ghost" icon={UserPlus} href={`/dashboard/issues/new?asset=${code}`}>Issue</FormButton>}
        {row.status === "IN_STOCK" && can("manage_assets") && <Button size="sm" variant="dangerGhost" icon={Trash2} onClick={() => ask("garbage", row)}>Garbage</Button>}
        {row.status === "ISSUED" && <FormButton size="sm" variant="ghost" icon={ArrowRightLeft} href={`/dashboard/transfer/new?asset=${code}`}>Transfer</FormButton>}
        {row.status === "ISSUED" && row.issue_id && can("manage_issues") && <Button size="sm" variant="ghost" icon={RotateCcw} onClick={() => ask("return", row)}>Return</Button>}
        {row.status === "GARBAGE" && isAdmin && can("manage_assets") && <Button size="sm" variant="dangerGhost" icon={Trash2} onClick={() => ask("delete", row)}>Delete permanently</Button>}
      </div>
    );
  };

  const columns = [
    { label: "Asset code", render: (r) => <Link href={`/dashboard/assets/${r.id}`} className="rounded"><AssetTag>{r.asset_code}</AssetTag></Link> },
    { label: "Make and model", render: (r) => [r.make, r.model].filter(Boolean).join(" ") || "—", className: "font-medium" },
    { label: "Serial number", render: (r) => r.serial_no || "—", className: "font-mono text-[13px]" },
    { label: "Vendor", render: (r) => r.vendor || "—", className: "text-muted" },
    { label: "Warranty", render: (r) => (r.warranty_years ? `${r.warranty_years} yr` : "—"), className: "text-muted whitespace-nowrap" },
    { label: "Status", render: (r) => <StatusBadge status={r.status} /> },
    { label: "Actions", render: actions },
  ];
  const code = dialog?.row.asset_code;

  return (
    <>
      <PageHeader title="Asset inventory" description="Every registered asset, its details and its current status.">
        {can("view_reports") && <Button icon={Download} busy={exporting} onClick={exportAssets}>Export CSV</Button>}
        <FormButton href="/dashboard/assets/new" variant="primary" icon={Plus}>Register asset</FormButton>
      </PageHeader>

      <Card flush>
        <div className="flex flex-col gap-3 border-b border-line px-5 py-3 md:flex-row md:items-center md:justify-between">
          <div role="group" aria-label="Filter by status" className="flex flex-wrap gap-1">
            {FILTERS.map(([key, label, count]) => (
              <button key={key} type="button" aria-pressed={status === key} onClick={() => setStatus(key)}
                className={`h-9 rounded-lg px-3 text-sm transition-colors ${status === key ? "bg-brand-soft font-medium text-brand" : "text-muted hover:bg-sunken hover:text-ink"}`}>
                {label}{stats && <span className="ml-1.5 tabular-nums">{stats[count]}</span>}
              </button>
            ))}
          </div>
          <SearchInput label="Search assets" value={list.input} onChange={list.setInput} />
        </div>
        <DataTable list={list} columns={columns} empty={status === "ALL" ? "No assets yet" : "No assets with this status"}
          emptyHint={status === "ALL" && can("manage_assets") ? "Register an asset to start the inventory." : undefined} />
        <Pagination list={list} />
      </Card>

      <ConfirmDialog open={dialog?.type === "return"} onClose={close} title="Return asset" confirmLabel="Return to stock" busyLabel="Returning…" icon={RotateCcw}
        onConfirm={() => finish(api(`/api/issues/${dialog.row.issue_id}/return`, { method: "POST" }), `${code} is back in stock`)}>
        <p><AssetTag>{code}</AssetTag></p>
        <p className="text-muted">This puts the asset back in stock and removes its current issue record.</p>
      </ConfirmDialog>

      <ConfirmDialog open={dialog?.type === "garbage"} onClose={close} title="Mark as garbage" confirmLabel="Mark as garbage" busyLabel="Marking…" danger icon={Trash2}
        onConfirm={() => finish(api(`/api/assets/${dialog.row.id}/garbage`, { method: "POST", body: { reason } }), `${code} marked as garbage`)}>
        <p><AssetTag>{code}</AssetTag></p>
        <p className="text-muted">The asset leaves the inventory and can&apos;t be issued again.</p>
        <Field label="Reason" value={reason} maxLength={255} placeholder="Damaged, obsolete, end of life" onChange={(e) => setReason(e.target.value)} />
      </ConfirmDialog>

      <ConfirmDialog open={dialog?.type === "delete"} onClose={close} title="Delete asset permanently" confirmLabel="Delete permanently" busyLabel="Deleting…" danger icon={Trash2}
        onConfirm={() => finish(api(`/api/assets/${dialog.row.id}`, { method: "DELETE" }), `${code} deleted`)}>
        <p><AssetTag>{code}</AssetTag></p>
        <Alert>This also deletes its issue, transfer and activity records. It can&apos;t be undone.</Alert>
      </ConfirmDialog>
    </>
  );
}
