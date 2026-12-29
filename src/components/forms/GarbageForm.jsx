// src/components/forms/GarbageForm.jsx
"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import SearchSelect from "@/components/SearchSelect";
import { Alert, Field, FormSection, FormShell } from "@/components/ui";
import { useApi } from "@/hooks/useApi";
import { useSubmit } from "@/hooks/useSubmit";
import { api } from "@/lib/client";

export default function GarbageForm({ preset = "", onDone, onCancel }) {
  const { data: assets, error: loadError } = useApi("/api/assets?available=true");
  const [code, setCode] = useState(preset);
  const [reason, setReason] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const asset = assets?.find((a) => a.asset_code === code);

  const { submit, busy, error, setError } = useSubmit(
    () => api(`/api/assets/${asset.id}/garbage`, { method: "POST", body: { reason } }),
    { success: `${code} marked as garbage`, onDone }
  );

  return (
    <FormShell onSubmit={() => (asset ? submit() : setError("Choose an asset that is in stock."))} onCancel={onCancel}
      error={error || loadError?.message} busy={busy} submitLabel="Mark as garbage" busyLabel="Marking…" icon={Trash2}>
      <FormSection plain>
        <div className="space-y-4">
          <Alert tone="warning">Garbage assets leave the inventory and can&apos;t be issued again.</Alert>
          <SearchSelect label="Asset in stock" required value={code} onChange={setCode} disabled={!assets}
            placeholder={assets ? "Search by code, make, model or serial" : "Loading assets…"}
            options={(assets ?? []).map((a) => ({ value: a.asset_code, label: `${a.asset_code} · ${a.make ?? ""} ${a.model ?? ""} (${a.serial_no})` }))} />
          <Field label="Reason" value={reason} maxLength={255} placeholder="Damaged, obsolete, end of life" onChange={(e) => setReason(e.target.value)} />
          <label className="flex w-fit cursor-pointer items-center gap-2.5 text-sm font-medium">
            <input type="checkbox" required className="size-4 accent-brand" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} />
            I confirm this asset is permanently unusable
          </label>
        </div>
      </FormSection>
    </FormShell>
  );
}
