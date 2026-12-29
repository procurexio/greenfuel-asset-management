// src/app/dashboard/transfer/history/page.jsx
"use client";

import { ArrowRight, ArrowRightLeft } from "lucide-react";
import { FormButton } from "@/components/FormDialog";
import { AssetTag, Badge, Card, DataTable, PageHeader, Pagination, SearchInput } from "@/components/ui";
import { usePagedList } from "@/hooks/useApi";
import { formatDate } from "@/lib/client";

const STATUS = {
  COMPLETED: ["stock", "Completed"], APPROVED: ["stock", "Approved"],
  PENDING: ["warn", "Pending"], REJECTED: ["danger", "Rejected"],
};

const columns = [
  { label: "Asset code", render: (r) => <AssetTag>{r.asset_code}</AssetTag> },
  { label: "Make and model", render: (r) => [r.make, r.model].filter(Boolean).join(" ") || "—", className: "font-medium" },
  { label: "Serial number", render: (r) => r.serial_no || "—", className: "font-mono text-[13px]" },
  {
    label: "From and to",
    className: "font-mono text-[13px] whitespace-nowrap",
    render: (r) => <span className="flex items-center gap-2">{r.from_emp_code} <ArrowRight size={14} aria-label="to" className="text-muted" /> {r.to_emp_code}</span>,
  },
  { label: "Date", render: (r) => formatDate(r.transfer_date), className: "whitespace-nowrap text-muted" },
  {
    label: "Status",
    render: (r) => {
      const [tone, label] = STATUS[String(r.status).toUpperCase()] ?? ["neutral", r.status || "Unknown"];
      return <Badge tone={tone}>{label}</Badge>;
    },
  },
];

export default function TransferHistoryPage() {
  const list = usePagedList("/api/transfers");
  return (
    <>
      <PageHeader title="Transfer history" description="Every handover between employees.">
        <SearchInput label="Search transfers" value={list.input} onChange={list.setInput} />
        <FormButton href="/dashboard/transfer/new" variant="primary" icon={ArrowRightLeft}>Transfer asset</FormButton>
      </PageHeader>
      <Card flush>
        <DataTable list={list} columns={columns} empty="No transfers yet" />
        <Pagination list={list} />
      </Card>
    </>
  );
}
