// src/components/forms/TransferForm.jsx
"use client";

import { useMemo, useState } from "react";
import { ArrowRight, ArrowRightLeft } from "lucide-react";
import SearchSelect from "@/components/SearchSelect";
import { Alert, Detail, Field, FormSection, FormShell } from "@/components/ui";
import { useApi } from "@/hooks/useApi";
import { useSubmit } from "@/hooks/useSubmit";
import { api } from "@/lib/client";

function Holder({ title, person }) {
  return (
    <div className="flex-1 rounded-lg bg-sunken px-4 py-3">
      <p className="text-sm text-muted">{title}</p>
      <p className="mt-0.5 font-medium">{person?.employee_name ?? "—"}</p>
      <dl className="mt-3 grid grid-cols-2 gap-3">
        <Detail label="Employee code" mono>{person?.emp_code}</Detail>
        <Detail label="Department">{person?.department}</Detail>
        <Detail label="Division">{person?.division}</Detail>
        <Detail label="Location">{person?.location}</Detail>
      </dl>
    </div>
  );
}

export default function TransferForm({ preset = "", onDone, onCancel }) {
  const issues = useApi("/api/issues");
  const people = useApi("/api/users");
  const [assetCode, setAssetCode] = useState(preset);
  const [toCode, setToCode] = useState("");
  const [reason, setReason] = useState("");

  const issued = useMemo(() => (issues.data ?? []).filter((i) => i.asset_code && i.emp_code), [issues.data]);
  const from = issued.find((i) => i.asset_code === assetCode);

  // The directory has one row per distinct department or location, so show each person once.
  const employees = useMemo(() => {
    const byCode = new Map();
    for (const person of people.data ?? []) if (!byCode.has(person.emp_code)) byCode.set(person.emp_code, person);
    return [...byCode.values()];
  }, [people.data]);
  const to = employees.find((p) => p.emp_code === toCode && p.emp_code !== from?.emp_code);

  const { submit, busy, error, setError } = useSubmit(
    () => api("/api/transfers", { method: "POST", body: { asset_code: assetCode, from_emp_code: from.emp_code, to_emp_code: to.emp_code, reason } }),
    { success: `${assetCode} transferred to ${to?.employee_name}`, onDone: () => { setAssetCode(""); setToCode(""); setReason(""); onDone?.(); } }
  );
  const onSubmit = () => (from && to ? submit() : setError("Choose an issued asset and a different employee."));

  return (
    <FormShell onSubmit={onSubmit} onCancel={onCancel} error={error || issues.error?.message || people.error?.message}
      busy={busy} submitLabel="Transfer asset" busyLabel="Transferring…" icon={ArrowRightLeft}>
      <FormSection plain>
        <div className="space-y-4">
          <SearchSelect label="Issued asset" required value={assetCode} onChange={setAssetCode} disabled={!issues.data}
            placeholder={issues.data ? "Search by code, model or current holder" : "Loading assets…"}
            options={issued.map((i) => ({ value: i.asset_code, label: `${i.asset_code} · ${i.make_model || "Unknown model"} (${i.employee_name})` }))} />
          {issues.data && assetCode && !from && <Alert tone="warning">{assetCode} is not issued to anyone right now.</Alert>}
          <SearchSelect label="New holder" required value={toCode} onChange={setToCode} disabled={!people.data}
            placeholder={people.data ? "Search by name, code or department" : "Loading employees…"}
            hint="Lists employees who already hold an asset."
            options={employees.filter((p) => p.emp_code !== from?.emp_code).map((p) => ({ value: p.emp_code, label: `${p.employee_name} · ${p.emp_code} (${p.department || "No department"})` }))} />
          <Field label="Reason" value={reason} maxLength={255} placeholder="Optional" onChange={(e) => setReason(e.target.value)} />
        </div>
      </FormSection>
      <FormSection plain>
        <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center">
          <Holder title="From" person={from} />
          <ArrowRight size={20} aria-hidden className="mx-auto shrink-0 rotate-90 text-muted sm:rotate-0" />
          <Holder title="To" person={to} />
        </div>
        <p className="mt-3 text-sm text-muted">The transfer takes effect immediately.</p>
      </FormSection>
    </FormShell>
  );
}
