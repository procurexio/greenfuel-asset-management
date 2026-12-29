// src/app/dashboard/software/[id]/page.jsx
"use client";

import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { Pencil } from "lucide-react";
import SoftwareForm from "@/components/forms/SoftwareForm";
import { useSession } from "@/components/SessionProvider";
import { AssetTag, Button, Card, Detail, DetailGrid, EmptyState, ErrorState, Loading, Meter, PageHeader } from "@/components/ui";
import { useApi } from "@/hooks/useApi";
import { dateInput, formatDate, usagePercent } from "@/lib/client";

export default function SoftwareDetailPage() {
  const router = useRouter();
  const { id } = useParams();
  const { can } = useSession();
  const editing = useSearchParams().get("mode") === "edit";
  const { data: software, error, reload } = useApi(`/api/software/${id}`);
  const assets = useApi(`/api/software/${id}/assets`);

  if (error) return <Card><ErrorState error={error} onRetry={reload} /></Card>;
  if (!software) return <Loading />;

  const leave = () => router.replace(`/dashboard/software/${id}`);
  const manage = can("manage_software");

  return (
    <>
      <PageHeader back={{ href: "/dashboard/software", label: "Software inventory" }} title={software.name}
        description={[software.vendor, software.version && `version ${software.version}`].filter(Boolean).join(", ")}>
        {!editing && manage && <Button variant="primary" icon={Pencil} href={`/dashboard/software/${id}?mode=edit`}>Edit</Button>}
      </PageHeader>
      {editing ? (
        <Card flush>
          <SoftwareForm key={software.id} onDone={leave} onCancel={leave}
            software={{ ...software, purchase_date: dateInput(software.purchase_date), expiry_date: dateInput(software.expiry_date) }} />
        </Card>
      ) : (
        <>
          <Card title="License usage">
            <p className="mb-2 flex justify-between text-sm">
              <span>{software.seats_used} of {software.seats_total} seats used</span>
              <span className="text-muted tabular-nums">{usagePercent(software)}%</span>
            </p>
            <Meter percent={usagePercent(software)} label="Seats used" />
          </Card>
          <Card title="Details">
            <DetailGrid>
              <Detail label="License type"><span className="capitalize">{software.license_type?.toLowerCase()}</span></Detail>
              <Detail label="License key" mono>{manage ? software.license_key : "Restricted"}</Detail>
              <Detail label="Purchase date">{formatDate(software.purchase_date)}</Detail>
              <Detail label="Expiry date">{formatDate(software.expiry_date)}</Detail>
              <Detail label="Notes">{software.notes}</Detail>
            </DetailGrid>
          </Card>
          <Card title="Installed on" flush action={assets.data?.length > 5 && <Button size="sm" variant="ghost" href={`/dashboard/software/${id}/assets`}>View all {assets.data.length}</Button>}>
            {assets.error ? <ErrorState error={assets.error} onRetry={assets.reload} /> : !assets.data ? <Loading />
              : !assets.data.length ? <EmptyState title="Not installed on any asset" /> : (
                <ul>
                  {assets.data.slice(0, 5).map((a) => (
                    <li key={a.assignment_id} className="border-b border-line last:border-0">
                      <Link href={`/dashboard/assets/${a.asset_id}`} className="flex items-center gap-4 px-5 py-3 text-sm hover:bg-sunken">
                        <AssetTag>{a.asset_code}</AssetTag> {a.make} {a.model}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
          </Card>
        </>
      )}
    </>
  );
}
