// src/components/forms/SoftwareForm.jsx
"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import FormFields from "@/components/FormFields";
import { Field, FormSection, FormShell } from "@/components/ui";
import { useSubmit } from "@/hooks/useSubmit";
import { api } from "@/lib/client";

const LICENSE_TYPES = ["PERPETUAL", "SUBSCRIPTION", "TRIAL", "OEM", "CONCURRENT"];

const sections = (minSeats, licenseTypes) => [
  ["Software", [
    { name: "name", label: "Software name", required: true, maxLength: 200 },
    { name: "version", label: "Version" },
    { name: "vendor", label: "Vendor" },
  ]],
  ["License", [
    { name: "license_type", label: "License type", options: licenseTypes },
    { name: "license_key", label: "License key", autoComplete: "off" },
    { name: "seats_total", label: "Total seats", type: "number", min: minSeats, step: 1, required: true },
    { name: "purchase_date", label: "Purchase date", type: "date" },
    { name: "expiry_date", label: "Expiry date", type: "date" },
  ]],
];

/** Registers software, or edits it when given `software`. */
export default function SoftwareForm({ software, onDone, onCancel }) {
  const [form, setForm] = useState(software ?? { license_type: "PERPETUAL", seats_total: 1 });
  const set = (name, value) => setForm((f) => ({ ...f, [name]: value }));
  const { submit, busy, error } = useSubmit(
    () => api(software ? `/api/software/${software.id}` : "/api/software", { method: software ? "PUT" : "POST", body: form }),
    { success: `${form.name} ${software ? "updated" : "registered"}`, onDone }
  );
  const types = LICENSE_TYPES.includes(form.license_type) || !form.license_type ? LICENSE_TYPES : [form.license_type, ...LICENSE_TYPES];

  return (
    <FormShell onSubmit={submit} onCancel={onCancel} error={error} busy={busy} submitLabel={software ? "Save changes" : "Register software"} icon={software ? undefined : Plus}>
      {sections(Math.max(1, software?.seats_used ?? 1), types).map(([title, fields]) => (
        <FormSection key={title} title={title}><FormFields fields={fields} values={form} onChange={set} /></FormSection>
      ))}
      <FormSection plain>
        <Field as="textarea" rows={3} label="Notes" value={form.notes} onChange={(e) => set("notes", e.target.value)} />
      </FormSection>
    </FormShell>
  );
}
