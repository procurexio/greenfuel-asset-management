// src/app/dashboard/software/[id]/assets/page.jsx
"use client";

import { useParams } from "next/navigation";
import { Eye } from "lucide-react";
import { AssetTag, Button, Card, DataTable, PageHeader, StatusBadge } from "@/components/ui";
import { useApi } from "@/hooks/useApi";
import { formatDate } from "@/lib/client";

const columns = [
  { label: "Asset code", render: (a) => <AssetTag>{a.asset_code}</AssetTag> },
  { label: "Make and model", render: (a) => [a.make, a.model].filter(Boolean).join(" ") || "—", className: "font-medium" },
  { label: "Serial number", render: (a) => a.serial_no || "—", className: "font-mono text-[13px]" },
  { label: "Status", render: (a) => <StatusBadge status={a.status} /> },
  { label: "Assigned", render: (a) => formatDate(a.assigned_at), className: "whitespace-nowrap text-muted" },
  { label: "Actions", render: (a) => <div className="flex justify-end"><Button size="sm" variant="ghost" icon={Eye} href={`/dashboard/assets/${a.asset_id}`}>View asset</Button></div> },
];

export default function SoftwareAssetsPage() {
  const { id } = useParams();
  const { data: software } = useApi(`/api/software/${id}`);
  const assets = useApi(`/api/software/${id}/assets`);
  const count = assets.data?.length;

  return (
    <>
      <PageHeader back={{ href: `/dashboard/software/${id}`, label: software?.name ?? "Software" }} title="Installed on"
        description={count === undefined ? undefined : `${count} ${count === 1 ? "asset uses" : "assets use"} this software.`} />
      <Card flush>
        <DataTable list={{ ...assets, rows: assets.data ?? [] }} columns={columns} rowKey={(a) => a.assignment_id} empty="Not installed on any asset" />
      </Card>
    </>
  );
}
