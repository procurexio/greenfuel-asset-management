// src/components/forms/AssetForm.jsx
"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import FormFields from "@/components/FormFields";
import { FormSection, FormShell } from "@/components/ui";
import { useSubmit } from "@/hooks/useSubmit";
import { api } from "@/lib/client";

const money = { type: "number", min: 0, step: "0.01" };
export const ASSET_SECTIONS = [
  ["Asset", [
    { name: "asset_code", label: "Asset code", required: true },
    { name: "make", label: "Make", required: true },
    { name: "model", label: "Model", required: true },
    { name: "serial_no", label: "Serial number", required: true },
  ]],
  ["Purchase", [
    { name: "vendor", label: "Vendor", required: true },
    { name: "po_no", label: "PO number" },
    { name: "invoice_no", label: "Invoice number", required: true },
    { name: "invoice_date", label: "Invoice date", type: "date", required: true },
    { name: "amount", label: "Amount (₹)", required: true, ...money },
  ]],
  ["Warranty", [
    { name: "warranty_years", label: "Warranty (years)", type: "number", min: 0, step: 1, required: true },
    { name: "warranty_start", label: "Warranty start", type: "date", required: true },
    { name: "warranty_end", label: "Warranty end", type: "date", required: true },
  ]],
];

export default function AssetForm({ onDone, onCancel }) {
  const [form, setForm] = useState({});
  const { submit, busy, error } = useSubmit(
    () => api("/api/assets", { method: "POST", body: form }),
    { success: `Asset ${form.asset_code} registered`, onDone }
  );

  return (
    <FormShell onSubmit={submit} onCancel={onCancel} error={error} busy={busy} submitLabel="Register asset" icon={Plus}>
      {ASSET_SECTIONS.map(([title, fields]) => (
        <FormSection key={title} title={title}>
          <FormFields fields={fields} values={form} onChange={(name, value) => setForm((f) => ({ ...f, [name]: value }))} />
        </FormSection>
      ))}
    </FormShell>
  );
}
