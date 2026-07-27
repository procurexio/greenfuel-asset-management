// src/app/dashboard/assets/new/page.jsx

"use client";
import { useState, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import React from "react";
import { ArrowLeft, Plus, CheckCircle } from "lucide-react";

const Field = React.memo(({ label, name, type = "text", placeholder = "", value, onChange, required }) => (
  <div className="space-y-1">
    <label htmlFor={name} className="text-xs font-medium text-secondary">
      {label} {required && <span className="text-danger">*</span>}
    </label>
    <input
      id={name}
      name={name}
      type={type}
      value={value ?? ""}
      onChange={onChange}
      placeholder={placeholder}
      className="w-full px-3 py-2.5 rounded-lg surface border border-default text-sm text-primary placeholder:text-secondary focus:outline-none focus:ring-2 focus:ring-accent-soft transition-all"
    />
  </div>
));
Field.displayName = "Field";

export default function NewAssetPage() {
  const router = useRouter();

  const [form, setForm] = useState({
    asset_code: "", make: "", model: "", serial_no: "",
    po_no: "", invoice_no: "", invoice_date: "", amount: "",
    vendor: "", warranty_years: "", warranty_start: "", warranty_end: "",
  });

  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState({ type: "", text: "" });

  const formSections = [
    {
      title: "Basic Information",
      fields: [
        { label: "Asset Code", name: "asset_code", required: true },
        { label: "Make", name: "make", required: true },
        { label: "Model", name: "model", required: true },
        { label: "Serial No", name: "serial_no", required: true },
      ],
    },
    {
      title: "Purchase Details",
      fields: [
        { label: "PO No", name: "po_no" },
        { label: "Invoice No", name: "invoice_no", required: true },
        { label: "Invoice Date", name: "invoice_date", type: "date", required: true },
        { label: "Amount", name: "amount", type: "number", required: true },
        { label: "Vendor", name: "vendor", required: true },
      ],
    },
    {
      title: "Warranty Information",
      fields: [
        { label: "Warranty (Years)", name: "warranty_years", type: "number", required: true },
        { label: "Warranty Start", name: "warranty_start", type: "date", required: true },
        { label: "Warranty End", name: "warranty_end", type: "date", required: true },
      ],
    },
  ];

  const requiredFields = useMemo(() =>
    formSections.flatMap(s => s.fields.filter(f => f.required).map(f => f.name)),
  []);

  const isFormValid = useMemo(() =>
    requiredFields.every((key) => String(form[key]).trim() !== ""),
  [form, requiredFields]);

  const onChange = useCallback((e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
  }, []);

  const onSubmit = async (e) => {
    e.preventDefault();
    setMsg({ type: "", text: "" });
    if (!isFormValid) { setMsg({ type: "error", text: "Please fill all required fields." }); return; }
    setSaving(true);
    try {
      const res = await fetch("/api/assets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ ...form, amount: Number(form.amount), warranty_years: Number(form.warranty_years) }),
      });
      if (res.status === 401) { window.location.href = "/"; return; }
      const data = await res.json();
      if (!res.ok) { setSaving(false); setMsg({ type: "error", text: data.message || "Failed to save asset" }); return; }
      setMsg({ type: "success", text: "Asset registered successfully!" });
      setTimeout(() => router.push("/dashboard/assets"), 800);
    } catch {
      setMsg({ type: "error", text: "Server error" });
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-primary">Register New Asset</h2>
          <p className="text-sm text-secondary">Add a new asset to the inventory</p>
        </div>
        <button
          onClick={() => router.push("/dashboard/assets")}
          className="px-4 py-2 rounded-lg surface border border-default flex items-center gap-2 text-sm text-secondary hover:surface-muted transition-colors"
        >
          <ArrowLeft size={15} /> Back to Inventory
        </button>
      </div>

      <form onSubmit={onSubmit} className="space-y-5">
        {formSections.map((section, idx) => (
          <div key={section.title} className="surface border border-default rounded-xl p-5">
            <div className="flex items-center gap-2.5 mb-4">
              <div className="w-6 h-6 rounded-full gradient-accent text-white text-xs flex items-center justify-center font-bold">
                {idx + 1}
              </div>
              <h3 className="text-sm font-semibold text-primary">{section.title}</h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {section.fields.map((field) => (
                <Field
                  key={field.name}
                  label={field.label}
                  name={field.name}
                  type={field.type}
                  required={field.required}
                  value={form[field.name]}
                  onChange={onChange}
                />
              ))}
            </div>
          </div>
        ))}

        {/* Message */}
        {msg.text && (
          <div className={`flex items-center gap-2 text-sm px-4 py-3 rounded-lg border ${
            msg.type === "success" ? "accent-bg accent border-default" : "bg-red-500/10 text-danger border-red-500/20"
          }`}>
            {msg.type === "success" && <CheckCircle size={16} />}
            {msg.text}
          </div>
        )}

        {/* Submit */}
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving || !isFormValid}
            className="px-5 py-2.5 rounded-lg gradient-accent text-white text-sm font-medium flex items-center gap-2 hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed shadow-md"
          >
            <Plus size={16} />
            {saving ? "Saving..." : "Register Asset"}
          </button>
        </div>
      </form>
    </div>
  );
}