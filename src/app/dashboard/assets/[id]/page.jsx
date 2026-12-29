// src/app/dashboard/assets/[id]/page.jsx
"use client";

import { useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { Pencil, Plus, X } from "lucide-react";
import EventList from "@/components/EventList";
import FormFields from "@/components/FormFields";
import { ASSET_SECTIONS } from "@/components/forms/AssetForm";
import { ConfirmDialog } from "@/components/Modal";
import SearchSelect from "@/components/SearchSelect";
import { useSession } from "@/components/SessionProvider";
import { useToast } from "@/components/Toast";
import { AssetTag, Button, Card, Detail, DetailGrid, EmptyState, ErrorState, FormSection, FormShell, Loading, PageHeader, StatusBadge } from "@/components/ui";
import { useApi } from "@/hooks/useApi";
import { useSubmit } from "@/hooks/useSubmit";
import { api, dateInput, formatDate, formatMoney } from "@/lib/client";

const DATES = ["invoice_date", "warranty_start", "warranty_end"];

// Older records may miss details, so editing only insists on what the API requires.
const EDIT_SECTIONS = ASSET_SECTIONS.map(([title, fields]) => [
  title, fields.map((f) => ({ ...f, required: ["asset_code", "serial_no"].includes(f.name) })),
]);

function EditAsset({ asset, onDone }) {
  const [form, setForm] = useState({ ...asset, ...Object.fromEntries(DATES.map((d) => [d, dateInput(asset[d])])) });
  const { submit, busy, error } = useSubmit(() => api(`/api/assets/${asset.id}`, { method: "PUT", body: form }), { success: `${form.asset_code} updated`, onDone });
  return (
    <Card flush>
      <FormShell onSubmit={submit} onCancel={onDone} error={error} busy={busy} submitLabel="Save changes">
        {EDIT_SECTIONS.map(([title, fields]) => (
          <FormSection key={title} title={title}>
            <FormFields fields={fields} values={form} onChange={(name, value) => setForm((f) => ({ ...f, [name]: value }))} />
          </FormSection>
        ))}
      </FormShell>
    </Card>
  );
}

function InstalledSoftware({ id }) {
  const { can } = useSession();
  const toast = useToast();
  const manage = can("manage_software");
  const assigned = useApi(`/api/software/asset/${id}`);
  const available = useApi(manage ? `/api/software?available=true&asset_id=${id}` : null);
  const [choice, setChoice] = useState("");
  const [removing, setRemoving] = useState(null);

  const { submit, busy, error } = useSubmit(
    () => api("/api/software/assign", { method: "POST", body: { software_id: choice, asset_id: id } }),
    { success: "Software assigned", onDone: () => setChoice("") }
  );

  return (
    <Card title="Installed software" flush>
      {manage && (
        <div className="border-b border-line px-5 py-4">
          <div className="flex items-end gap-2">
            <div className="min-w-0 flex-1">
              <SearchSelect label="Assign software" value={choice} onChange={setChoice} disabled={!available.data} placeholder="Search available licenses"
                options={(available.data ?? []).map((s) => ({ value: s.id, label: [`${s.name} ${s.version ?? ""}`.trim(), s.vendor, s.license_key && `key ending ${s.license_key.slice(-4)}`].filter(Boolean).join(" · ") }))} />
            </div>
            <Button variant="primary" icon={Plus} disabled={!choice} busy={busy} onClick={submit}>Assign</Button>
          </div>
          {error && <p role="alert" className="mt-2 text-sm text-danger">{error}</p>}
        </div>
      )}
      {assigned.error ? <ErrorState error={assigned.error} onRetry={assigned.reload} /> : !assigned.data ? <Loading />
        : !assigned.data.length ? <EmptyState title="No software assigned" /> : (
          <ul>
            {assigned.data.map((s) => (
              <li key={s.assignment_id} className="flex items-center justify-between gap-3 border-b border-line px-5 py-3 last:border-0">
                <div className="min-w-0 text-sm">
                  <p className="font-medium">{s.name} {s.version}</p>
                  <p className="text-muted">{[s.vendor, s.license_type?.toLowerCase()].filter(Boolean).join(", ")}</p>
                </div>
                {manage && <Button size="sm" variant="dangerGhost" icon={X} onClick={() => setRemoving(s)}>Remove</Button>}
              </li>
            ))}
          </ul>
        )}
      <ConfirmDialog open={Boolean(removing)} onClose={() => setRemoving(null)} title="Remove software" confirmLabel="Remove" busyLabel="Removing…" danger
        onConfirm={async () => {
          await api(`/api/software/assign/${removing.assignment_id}`, { method: "DELETE" });
          toast.success(`${removing.name} removed`);
          setRemoving(null);
        }}>
        <p>Remove {removing?.name} from this asset? Its license seat becomes available again.</p>
      </ConfirmDialog>
    </Card>
  );
}

export default function AssetDetailPage() {
  const router = useRouter();
  const { id } = useParams();
  const { can } = useSession();
  const editing = useSearchParams().get("mode") === "edit";
  const { data: asset, error, reload } = useApi(`/api/assets/${id}`);
  const history = useApi(`/api/assets/${id}/history`);

  if (error) return <Card><ErrorState error={error} onRetry={reload} /></Card>;
  if (!asset) return <Loading />;

  return (
    <>
      <PageHeader back={{ href: "/dashboard/assets", label: "Asset inventory" }}
        title={<>{[asset.make, asset.model].filter(Boolean).join(" ") || "Asset"} <StatusBadge status={asset.status} /></>}
        description={<AssetTag>{asset.asset_code}</AssetTag>}>
        {!editing && can("manage_assets") && <Button variant="primary" icon={Pencil} href={`/dashboard/assets/${id}?mode=edit`}>Edit</Button>}
      </PageHeader>

      {editing ? <EditAsset key={asset.id} asset={asset} onDone={() => router.replace(`/dashboard/assets/${id}`)} /> : (
        <>
          <Card title="Details">
            <DetailGrid>
              <Detail label="Serial number" mono>{asset.serial_no}</Detail>
              <Detail label="Vendor">{asset.vendor}</Detail>
              <Detail label="Amount">{formatMoney(asset.amount)}</Detail>
              <Detail label="PO number">{asset.po_no}</Detail>
              <Detail label="Invoice number">{asset.invoice_no}</Detail>
              <Detail label="Invoice date">{formatDate(asset.invoice_date)}</Detail>
              <Detail label="Warranty">{asset.warranty_years ? `${asset.warranty_years} years` : null}</Detail>
              <Detail label="Warranty period">{asset.warranty_start || asset.warranty_end ? `${formatDate(asset.warranty_start)} to ${formatDate(asset.warranty_end)}` : null}</Detail>
            </DetailGrid>
          </Card>
          <div className={`grid items-start gap-6 ${can("view_software") ? "lg:grid-cols-2" : ""}`}>
            <Card title="Usage history" flush>
              {history.error ? <ErrorState error={history.error} onRetry={history.reload} /> : !history.data ? <Loading />
                : !history.data.timeline.length ? <EmptyState title="No history yet" />
                : <EventList events={history.data.timeline.map((h) => ({ ...h, date: h.event_date }))} />}
            </Card>
            {can("view_software") && <InstalledSoftware id={id} />}
          </div>
        </>
      )}
    </>
  );
}
