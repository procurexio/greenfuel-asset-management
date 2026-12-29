// src/app/dashboard/reports/page.jsx
"use client";

import { useState } from "react";
import { Download } from "lucide-react";
import { useToast } from "@/components/Toast";
import { Button, Card, PageHeader } from "@/components/ui";
import { downloadReport } from "@/lib/client";

const REPORTS = [
  ["Assets", [
    ["assets", "All assets", "The complete inventory with purchase, warranty and current holder."],
    ["issued", "Issued assets", "Assets held by employees, with their system details."],
    ["garbage", "Garbage assets", "Retired assets with the reason and disposal date."],
    ["transfers", "Transfer history", "Every handover between employees."],
  ]],
  ["Software", [
    ["software_inventory", "Software inventory", "All software and license information, including deleted records."],
    ["software_assignments", "Software assignments", "Which software is or was installed on which asset."],
    ["software_seats", "License utilization", "Seats used and available for each product."],
  ]],
];

export default function ReportsPage() {
  const toast = useToast();
  const [busy, setBusy] = useState(null);

  const download = async (type) => {
    setBusy(type);
    try { await downloadReport(type); } catch (err) { toast.error(err.message); }
    setBusy(null);
  };

  return (
    <>
      <PageHeader title="Reports" description="Download current data as CSV for Excel or Google Sheets." />
      <div className="grid items-start gap-6 xl:grid-cols-2">
        {REPORTS.map(([group, reports]) => (
          <Card key={group} title={group} flush>
            <ul>
              {reports.map(([type, title, description]) => (
                <li key={type} className="flex items-center justify-between gap-4 border-b border-line px-5 py-4 last:border-0">
                  <div>
                    <p className="text-sm font-medium">{title}</p>
                    <p className="mt-0.5 text-sm text-muted">{description}</p>
                  </div>
                  <Button size="sm" icon={Download} busy={busy === type} disabled={Boolean(busy)} onClick={() => download(type)} aria-label={`Download ${title}`}>Download</Button>
                </li>
              ))}
            </ul>
          </Card>
        ))}
      </div>
    </>
  );
}
