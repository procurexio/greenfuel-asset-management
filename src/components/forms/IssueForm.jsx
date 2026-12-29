// src/components/forms/IssueForm.jsx
"use client";

import { useEffect, useState } from "react";
import { FileCheck } from "lucide-react";
import FormFields from "@/components/FormFields";
import SearchSelect from "@/components/SearchSelect";
import { Alert, Detail, FormSection, FormShell } from "@/components/ui";
import { useApi } from "@/hooks/useApi";
import { useSubmit } from "@/hooks/useSubmit";
import { api, formatDate } from "@/lib/client";
import { CHECKLIST_DEFAULTS, CHECKLIST_FIELDS, EMPLOYEE_FIELDS, SYSTEM_FIELDS } from "@/lib/issue-fields";

export default function IssueForm({ preset = "", onDone, onCancel }) {
  const { data: assets, error: loadError } = useApi("/api/assets?available=true");
  const [form, setForm] = useState({ ...CHECKLIST_DEFAULTS, asset_code: preset });
  const [formId, setFormId] = useState("");
  const asset = assets?.find((a) => a.asset_code === form.asset_code);
  const set = (name, value) => setForm((f) => ({ ...f, [name]: value }));

  useEffect(() => {
    const day = new Date().toISOString().slice(0, 10).replaceAll("-", "");
    setFormId(`GF-IT-${day}-${Math.floor(1000 + Math.random() * 9000)}`);
  }, []);

  const { submit, busy, error, setError } = useSubmit(
    () => api("/api/issues", { method: "POST", body: form }),
    { success: `${form.asset_code} issued to ${form.employee_name}`, onDone }
  );
  const onSubmit = () => (asset ? submit() : setError("Choose an asset that is in stock."));

  return (
    <FormShell onSubmit={onSubmit} onCancel={onCancel} error={error || loadError?.message} busy={busy} submitLabel="Issue asset" busyLabel="Issuing…" icon={FileCheck}>
      <FormSection title="Asset" description={formId && `Form ${formId}, ${formatDate(new Date().toISOString())}`} plain>
        <SearchSelect label="Asset in stock" required value={form.asset_code} onChange={(value) => set("asset_code", value)}
          disabled={!assets} placeholder={assets ? "Search by code, make, model or serial" : "Loading assets…"}
          options={(assets ?? []).map((a) => ({ value: a.asset_code, label: `${a.asset_code} · ${a.make ?? ""} ${a.model ?? ""} (${a.serial_no})` }))} />
        {assets && form.asset_code && !asset && <div className="mt-3"><Alert tone="warning">{form.asset_code} is no longer in stock.</Alert></div>}
        {asset && (
          <dl className="mt-4 grid grid-cols-1 gap-4 rounded-lg bg-sunken px-4 py-3 sm:grid-cols-3">
            <Detail label="Make">{asset.make}</Detail>
            <Detail label="Model">{asset.model}</Detail>
            <Detail label="Serial number" mono>{asset.serial_no}</Detail>
          </dl>
        )}
      </FormSection>
      <FormSection title="Employee"><FormFields fields={EMPLOYEE_FIELDS} values={form} onChange={set} /></FormSection>
      <FormSection title="System details"><FormFields fields={SYSTEM_FIELDS} values={form} onChange={set} /></FormSection>
      <FormSection title="Setup checklist"><FormFields fields={CHECKLIST_FIELDS} values={form} onChange={set} /></FormSection>
      <FormSection title="Declaration" plain>
        <p className="text-sm text-muted">I acknowledge receipt of the IT assets and agree to use them strictly for company purposes.</p>
        <label className="mt-3 flex w-fit cursor-pointer items-center gap-2.5 text-sm font-medium">
          <input type="checkbox" required className="size-4 accent-brand" checked={form.terms === "agreed"} onChange={(e) => set("terms", e.target.checked ? "agreed" : "")} />
          I agree to the terms and conditions
        </label>
      </FormSection>
    </FormShell>
  );
}
