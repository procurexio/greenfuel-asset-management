// src/app/dashboard/issues/page.jsx
"use client";

import Link from "next/link";
import { Eye, FileText, Pencil, Plus } from "lucide-react";
import { FormButton } from "@/components/FormDialog";
import { useSession } from "@/components/SessionProvider";
import { AssetTag, Button, Card, DataTable, PageHeader, Pagination, SearchInput } from "@/components/ui";
import { usePagedList } from "@/hooks/useApi";
import { formatDate } from "@/lib/client";

export default function IssuesPage() {
  const { can } = useSession();
  const list = usePagedList("/api/issues");

  const columns = [
    { label: "Employee", render: (r) => <Link href={`/dashboard/issues/${r.id}`} className="rounded font-medium hover:text-brand">{r.employee_name}</Link> },
    { label: "Code", render: (r) => r.emp_code, className: "font-mono text-[13px]" },
    { label: "Department", render: (r) => r.department || "—", className: "text-muted" },
    { label: "Asset code", render: (r) => <AssetTag>{r.asset_code}</AssetTag> },
    { label: "Make and model", render: (r) => r.make_model || "—" },
    { label: "Serial number", render: (r) => r.serial_no || "—", className: "font-mono text-[13px]" },
    { label: "Issued on", render: (r) => formatDate(r.created_at), className: "whitespace-nowrap text-muted" },
    {
      label: "Actions",
      render: (r) => (
        <div className="flex justify-end gap-1">
          <Button size="sm" variant="ghost" icon={Eye} href={`/dashboard/issues/${r.id}`}>View</Button>
          <Button size="sm" variant="ghost" icon={FileText} href={`/api/issues/${r.id}/form`} target="_blank" prefetch={false}>PDF</Button>
          {can("manage_issues") && <Button size="sm" variant="ghost" icon={Pencil} href={`/dashboard/issues/${r.id}?mode=edit`}>Edit</Button>}
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader title="Issued assets" description="Assets currently held by employees.">
        <SearchInput label="Search employee or asset" value={list.input} onChange={list.setInput} />
        <FormButton href="/dashboard/issues/new" variant="primary" icon={Plus}>Issue asset</FormButton>
      </PageHeader>
      <Card flush>
        <DataTable list={list} columns={columns} empty="No assets are issued" />
        <Pagination list={list} />
      </Card>
    </>
  );
}
