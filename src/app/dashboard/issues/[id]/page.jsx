// src/app/dashboard/issues/[id]/page.jsx

"use client";
import { useEffect, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Edit, Save, FileText } from "lucide-react";
import FormInput from "@/components/FormInput";
import FormSelectSearchable from "@/components/FormSelectSearchable";

export default function IssueDetailPage() {
  const router = useRouter();
  const { id } = useParams();
  const search = useSearchParams();
  const mode = search.get("mode") || "view";
  const isEdit = mode === "edit";
  const [issue, setIssue] = useState(null);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchIssue = async () => {
      try {
        const res = await fetch(`/api/issues/${id}`, { credentials: "include" });
        if (res.status === 401) { window.location.href = "/"; return; }
        if (!res.ok) return;
        setIssue(await res.json());
      } catch (err) { console.error("Failed to fetch issue:", err); }
      finally { setLoading(false); }
    };
    fetchIssue();
  }, [id]);

  const onChange = (field, value) => setIssue((prev) => ({ ...prev, [field]: value || "" }));

  const onSave = async () => {
    setSaving(true);
    try {
      const res = await fetch(`/api/issues/${id}`, {
        method: "PUT", headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          employee_name: issue.employee_name, emp_code: issue.emp_code,
          department: issue.department, division: issue.division,
          designation: issue.designation, location: issue.location,
          phone: issue.phone, email: issue.email, ip_address: issue.ip_address,
          os_software: issue.os_software, hostname: issue.hostname, remarks: issue.remarks,
          terms: issue.terms, os_name: issue.os_name, os_version: issue.os_version,
          office_version: issue.office_version, antivirus: issue.antivirus,
          windows_update: issue.windows_update, local_admin_removed: issue.local_admin_removed,
          printer_configured: issue.printer_configured, sap: issue.sap,
          backup_configured: issue.backup_configured, zip_7: issue.zip_7,
          chrome: issue.chrome, onedrive: issue.onedrive, laptop_bag: issue.laptop_bag,
          rmm_agent: issue.rmm_agent, physical_condition: issue.physical_condition,
        }),
      });
      if (res.status === 401) { window.location.href = "/"; return; }
      if (res.ok) router.replace(`/dashboard/issues/${id}?mode=view`);
    } catch (err) { console.error("Update failed", err); }
    finally { setSaving(false); }
  };

  if (loading) return (
    <div className="flex items-center justify-center py-20">
      <div className="w-10 h-10 border-3 border-[color:var(--accent)]/30 border-t-[color:var(--accent)] rounded-full animate-spin" />
    </div>
  );

  if (!issue) return <div className="text-secondary">Issue not found</div>;

  const sections = [
    {
      title: "Employee Information",
      fields: [
        { label: "Employee Name", key: "employee_name", editable: true },
        { label: "Employee Code", key: "emp_code", editable: true },
        { label: "Department", key: "department", type: "select", editable: true, options: ["IT", "HR", "Finance", "Operations", "Sales", "Admin"] },
        { label: "Division", key: "division", type: "select", editable: true, options: ["CNG", "BATTERY", "CORPORATE", "GUJARAT"] },
        { label: "Designation", key: "designation", editable: true },
        { label: "Location", key: "location", editable: true },
        { label: "Phone", key: "phone", editable: true },
        { label: "Email", key: "email", type: "email", editable: true },
      ],
    },
    {
      title: "Asset Details",
      fields: [
        { label: "Asset Code", key: "asset_code", editable: false },
        { label: "Make / Model", key: "make_model", editable: false },
        { label: "Serial No", key: "serial_no", editable: false },
      ],
    },
    {
      title: "Technical / Remarks",
      fields: [
        { label: "IP Address", key: "ip_address", editable: true },
        { label: "OS / Software", key: "os_software", editable: true },
        { label: "Hostname", key: "hostname", editable: true },
        { label: "Remarks", key: "remarks", editable: true },
      ],
    },
    {
      title: "OS & Software Configuration",
      fields: [
        { label: "OS Name", key: "os_name", editable: true },
        { label: "OS Version", key: "os_version", editable: true },
        { label: "Office Version", key: "office_version", editable: true },
        { label: "Antivirus", key: "antivirus", editable: true },
        ...(["windows_update", "local_admin_removed", "printer_configured", "sap", "backup_configured", "zip_7", "chrome", "onedrive", "laptop_bag"]
          .map(key => ({
            label: key.replace(/_/g, " ").replace(/\b\w/g, l => l.toUpperCase()),
            key, type: "select", editable: true, options: ["YES", "NO"],
          }))),
        { label: "RMM Agent", key: "rmm_agent", editable: true },
        { label: "Physical Condition", key: "physical_condition", editable: true },
      ],
    },
  ];

  const renderField = (field) => {
    const isFieldEditable = field.editable && isEdit;
    const fieldValue = issue[field.key] || "";

    if (field.type === "select" && field.options && isFieldEditable) {
      return (
        <FormSelectSearchable
          key={field.key} label={field.label} options={field.options}
          value={fieldValue} onChange={(e) => onChange(field.key, e.target.value)}
          placeholder={`Select ${field.label.toLowerCase()}...`}
          searchPlaceholder={`Search...`}
        />
      );
    }

    return (
      <FormInput
        key={field.key} label={field.label} type={field.type || "text"}
        value={fieldValue} readOnly={!isFieldEditable}
        onChange={isFieldEditable ? (e) => onChange(field.key, e.target.value) : undefined}
      />
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-primary flex items-center gap-2">
            <FileText className="accent" size={22} />
            Issue {isEdit ? "Edit" : "Details"}
          </h2>
          <p className="text-sm text-secondary">Asset Code: {issue.asset_code}</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => router.push("/dashboard/issues")} className="px-3 py-2 rounded-lg surface border border-default flex items-center gap-2 text-sm text-secondary hover:surface-muted transition-colors">
            <ArrowLeft size={15} /> Back
          </button>
          {!isEdit && (
            <button onClick={() => router.push(`/dashboard/issues/${id}?mode=edit`)} className="px-3 py-2 rounded-lg gradient-accent text-white text-sm font-medium flex items-center gap-2 hover:opacity-90 transition-opacity">
              <Edit size={15} /> Edit
            </button>
          )}
        </div>
      </div>

      {/* Sections */}
      {sections.map((section) => (
        <div key={section.title} className="surface border border-default rounded-xl p-5">
          <h3 className="text-sm font-semibold text-primary mb-4">{section.title}</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {section.fields.map(renderField)}
          </div>
        </div>
      ))}

      {/* Save */}
      {isEdit && (
        <div className="sticky bottom-4 flex justify-end">
          <button onClick={onSave} disabled={saving} className="px-5 py-2.5 rounded-lg gradient-accent text-white text-sm font-medium flex items-center gap-2 shadow-lg disabled:opacity-50 hover:opacity-90 transition-opacity">
            <Save size={15} /> {saving ? "Saving…" : "Save Changes"}
          </button>
        </div>
      )}
    </div>
  );
}