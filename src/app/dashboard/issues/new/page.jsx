// app/dashboard/issues/new/page.jsx
"use client";
import { useEffect, useState, useMemo, useCallback } from "react";
import { ArrowLeft, FileCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import FormInput from "@/components/FormInput";
import FormSelectSearchable from "@/components/FormSelectSearchable";

/* ============================
   Form Field Builder
============================ */
const FieldBuilder = ({ field, formData, handleChange, assets, selectedAssetCode, handleAssetChange }) => {
  const commonProps = {
    label: field.label,
    value: formData[field.name] || field.defaultValue || "",
    placeholder: field.placeholder,
  };

  if (field.name === "asset_code") {
    const assetOptions = assets.map((a) => ({
      value: a.asset_code,
      label: `${a.asset_code} - ${a.make} ${a.model} (${a.serial_no})`,
    }));
    return (
      <FormSelectSearchable
        {...commonProps}
        options={assetOptions}
        value={selectedAssetCode}
        disabled={assets.length === 0}
        onChange={(e) => handleAssetChange(e.target.value)}
        searchPlaceholder="Type to search assets..."
      />
    );
  }

  if (field.type === "select" && field.options) {
    return (
      <FormSelectSearchable
        {...commonProps}
        options={field.options}
        allowCustom={field.allowCustom}
        onChange={(e) => handleChange(field.name, e.target.value)}
        searchPlaceholder={`Search ${field.label.toLowerCase()}...`}
      />
    );
  }

  return (
    <FormInput
      {...commonProps}
      type={field.type || "text"}
      readOnly={field.readOnly}
      onChange={field.readOnly ? undefined : (e) => handleChange(field.name, e.target.value)}
    />
  );
};

/* ============================
   Main Component
============================ */
export default function NewAssetIssueForm() {
  const router = useRouter();
  const [formId, setFormId] = useState("");
  const [today, setToday] = useState("");
  const [assets, setAssets] = useState([]);
  const [selectedAsset, setSelectedAsset] = useState(null);
  const [selectedAssetCode, setSelectedAssetCode] = useState("");
  const [formData, setFormData] = useState({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const now = new Date();
    const datePart = now.toISOString().split("T")[0].replace(/-/g, "");
    const randomPart = Math.floor(1000 + Math.random() * 9000);
    setFormId(`GF-IT-${datePart}-${randomPart}`);
    setToday(now.toISOString().split("T")[0]);

    const fetchAssets = async () => {
      try {
        const res = await fetch("/api/assets?available=true", { credentials: "include" });
        if (res.status === 401) { window.location.href = "/"; return; }
        const data = await res.json();
        setAssets(Array.isArray(data) ? data.filter((a) => a.status === "IN_STOCK") : []);
      } catch (err) { console.error("Failed to fetch assets:", err); }
    };
    fetchAssets();
  }, []);

  const handleChange = useCallback((field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  }, []);

  const handleAssetChange = useCallback((assetCode) => {
    setSelectedAssetCode(assetCode);
    const asset = assets.find((a) => a.asset_code === assetCode);
    setSelectedAsset(asset || null);
    setFormData((prev) => ({
      ...prev,
      asset_code: assetCode,
      make_model: asset ? `${asset.make} ${asset.model}` : "",
      serial_no: asset?.serial_no || "",
    }));
  }, [assets]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.asset_code) { alert("Please select an asset"); return; }
    if (!formData.employee_name || !formData.emp_code) { alert("Employee details are required"); return; }
    if (formData.terms !== "agreed") { alert("You must agree to terms & conditions"); return; }
    setSubmitting(true);
    try {
      const res = await fetch("/api/issues", {
        method: "POST", headers: { "Content-Type": "application/json" },
        credentials: "include", body: JSON.stringify(formData),
      });
      if (res.status === 401) { window.location.href = "/"; return; }
      const result = await res.json();
      if (!res.ok) throw new Error(result.message || "Failed to create issue");
      router.push("/dashboard/issues");
    } catch (err) { alert(err.message); }
    finally { setSubmitting(false); }
  };

  const formSections = useMemo(() => [
    {
      title: null,
      fields: [
        { label: "Form Code", name: "form_id", readOnly: true, defaultValue: formId },
        { label: "Date", name: "date", type: "date", readOnly: true, defaultValue: today },
      ],
    },
    {
      title: "Employee Information",
      fields: [
        { label: "Employee Name", name: "employee_name" },
        { label: "Employee Code", name: "emp_code" },
        {
          label: "Department", name: "department", type: "select", allowCustom: true,
          placeholder: "Select or type department...",
          options: ["IT", "HR", "Finance", "Operations", "Sales", "Admin",
            "Application Engineering", "Production", "Quality", "Store", "Service",
            "Vendor Development", "Security", "Research & Development", "Project", "Purchase", "Maintenance"],
        },
        {
          label: "Division", name: "division", type: "select",
          options: ["CNG", "BATTERY", "CORPORATE", "GUJARAT"],
          placeholder: "Select division...",
        },
        { label: "Designation", name: "designation" },
        { label: "Location", name: "location" },
        { label: "Phone", name: "phone" },
        { label: "Email", name: "email", type: "email" },
      ],
    },
    {
      title: "Asset Details",
      fields: [
        { label: "Asset Code", name: "asset_code", placeholder: "Search by asset code, make, model, or serial..." },
        { label: "Make", name: "make", readOnly: true, defaultValue: selectedAsset?.make },
        { label: "Model", name: "model", readOnly: true, defaultValue: selectedAsset?.model },
        { label: "Serial No", name: "serial_no", readOnly: true, defaultValue: selectedAsset?.serial_no },
        { label: "IP Address", name: "ip_address" },
      ],
    },
    {
      title: "System Configuration",
      fields: [
        { label: "Operating System / Software", name: "os_software", placeholder: "Windows 11, MS Office 2021, Antivirus" },
        { label: "Hostname", name: "hostname", placeholder: "GF-LAP-023" },
      ],
    },
    {
      title: "Operating Systems & Software Details",
      fields: [
        { label: "Operating System Name", name: "os_name", placeholder: "Windows" },
        { label: "OS Version", name: "os_version", placeholder: "11 Pro" },
        { label: "Microsoft Office Version", name: "office_version", placeholder: "Office 2021" },
        { label: "Antivirus", name: "antivirus", placeholder: "Sophos" },
        ...(["windows_update", "local_admin_removed", "printer_configured", "sap", "backup_configured", "zip_7", "chrome", "onedrive", "laptop_bag"]
          .map(key => ({
            label: key.replace(/_/g, " ").replace(/\b\w/g, l => l.toUpperCase()),
            name: key, type: "select", options: ["YES", "NO"],
            defaultValue: ["sap", "backup_configured"].includes(key) ? "NO" : "YES",
            placeholder: "Select option...",
          }))),
        { label: "RMM Agent", name: "rmm_agent", placeholder: "Kaseya / Intune" },
        { label: "Physical Condition", name: "physical_condition", placeholder: "Good" },
      ],
    },
  ], [formId, today, selectedAsset]);

  const isFormValid = useMemo(() =>
    formData.asset_code && formData.employee_name && formData.emp_code && formData.terms === "agreed",
  [formData]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-primary">Issue IT Asset</h2>
          <p className="text-sm text-secondary">Asset Issue / Undertaking Form</p>
        </div>
        <button onClick={() => router.back()}
          className="px-3 py-2 rounded-lg surface border border-default flex items-center gap-2 text-sm text-secondary hover:surface-muted transition-colors">
          <ArrowLeft size={15} /> Back
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        {formSections.map((section, index) => (
          <div key={index} className="surface border border-default rounded-xl p-5">
            {section.title && (
              <div className="flex items-center gap-2.5 mb-4">
                <div className="w-6 h-6 rounded-full gradient-accent text-white text-xs flex items-center justify-center font-bold">
                  {index}
                </div>
                <h3 className="text-sm font-semibold text-primary">{section.title}</h3>
              </div>
            )}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {section.fields.map((field) => (
                <FieldBuilder
                  key={field.name} field={field} formData={formData}
                  handleChange={handleChange} assets={assets}
                  selectedAssetCode={selectedAssetCode} handleAssetChange={handleAssetChange}
                />
              ))}
            </div>
          </div>
        ))}

        {/* Declaration */}
        <div className="surface border border-default rounded-xl p-5">
          <h3 className="text-sm font-semibold text-primary mb-3">Declaration</h3>
          <p className="text-sm text-secondary mb-4 leading-relaxed">
            I acknowledge receipt of the IT assets and agree to use them strictly for company purposes.
          </p>
          <label className="flex items-center gap-2 text-sm text-primary cursor-pointer">
            <input
              type="checkbox" className="w-4 h-4 cursor-pointer rounded"
              checked={formData.terms === "agreed"}
              onChange={(e) => handleChange("terms", e.target.checked ? "agreed" : "")}
            />
            I agree to the terms & conditions
          </label>
        </div>

        {/* Submit */}
        <div className="flex justify-end">
          <button
            type="submit" disabled={submitting || !isFormValid}
            className="px-5 py-2.5 rounded-lg font-medium gradient-accent text-white flex items-center gap-2 shadow-lg hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed text-sm"
          >
            <FileCheck size={16} />
            {submitting ? "Submitting..." : "Issue Asset"}
          </button>
        </div>
      </form>
    </div>
  );
}