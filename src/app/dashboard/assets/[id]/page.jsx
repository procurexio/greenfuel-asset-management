// src/app/dashboard/assets/[id]/page.jsx

"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams, useSearchParams } from "next/navigation";
import {
  ArrowLeft, Edit, Save, UserPlus, ArrowRightLeft, RotateCcw, Trash2, Settings, Plus, X
} from "lucide-react";

export default function AssetDetailPage() {
  const router = useRouter();
  const { id } = useParams();
  const search = useSearchParams();
  const isEdit = search.get("mode") === "edit";

  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(true);
  const [history, setHistory] = useState([]);
  const [userRole, setUserRole] = useState(null);

  const [softwareList, setSoftwareList] = useState([]);
  const [assignedSoftware, setAssignedSoftware] = useState([]);
  const [selectedSoftware, setSelectedSoftware] = useState("");

  useEffect(() => {
    const fetchAll = async () => {
      try {
        const [assetRes, historyRes, softwareRes, assignedRes, meRes] = await Promise.all([
          fetch(`/api/assets/${id}`, { credentials: "include" }),
          fetch(`/api/assets/${id}/history`, { credentials: "include" }),
          fetch(`/api/software?available=true&asset_id=${id}`, { credentials: "include" }),
          fetch(`/api/software/asset/${id}`, { credentials: "include" }),
          fetch("/api/auth/me", { credentials: "include" }),
        ]);

        if (assetRes.status === 401 || historyRes.status === 401 || meRes.status === 401) {
          window.location.href = "/"; return;
        }

        setForm(await assetRes.json());
        const historyData = await historyRes.json();
        setHistory(historyData.timeline || []);
        setSoftwareList(await softwareRes.json() || []);
        setAssignedSoftware(await assignedRes.json() || []);
        const meData = await meRes.json();
        setUserRole(meData.role);

        // Redirect if trying to edit without permission
        const isAdminOrManager = meData.role === "admin" || meData.role === "manager";
        if (isEdit && !isAdminOrManager) {
          router.replace(`/dashboard/assets/${id}?mode=view`);
        }
      } catch (err) { console.error(err); }
      finally { setLoading(false); }
    };
    fetchAll();
  }, [id, isEdit, router]);


  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const onSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch(`/api/assets/${id}`, {
        method: "PUT", headers: { "Content-Type": "application/json" },
        credentials: "include", body: JSON.stringify(form),
      });
      if (res.status === 401) { window.location.href = "/"; return; }
      setSaving(false);
      if (res.ok) { setMsg("Asset updated successfully"); router.replace(`/dashboard/assets/${id}?mode=view`); }
      else setMsg("Failed to update asset");
    } catch { setMsg("Failed to update asset"); setSaving(false); }
  };

  const assignSoftware = async () => {
    if (!selectedSoftware) return;
    const res = await fetch("/api/software/assign", {
      method: "POST", headers: { "Content-Type": "application/json" },
      credentials: "include", body: JSON.stringify({ software_id: selectedSoftware, asset_id: id }),
    });
    if (res.ok) {
      const updated = await fetch(`/api/software/asset/${id}`, { credentials: "include" });
      setAssignedSoftware(await updated.json());
      setSelectedSoftware("");
    } else alert("Failed to assign software");
  };

  const removeSoftware = async (assignmentId) => {
    const res = await fetch(`/api/software/assign/${assignmentId}`, { method: "DELETE", credentials: "include" });
    if (res.ok) setAssignedSoftware(prev => prev.filter(s => s.assignment_id !== assignmentId));
    else alert("Failed to remove software");
  };

  if (loading) return (
    <div className="flex items-center justify-center py-20">
      <div className="w-10 h-10 border-3 border-[color:var(--accent)]/30 border-t-[color:var(--accent)] rounded-full animate-spin" />
    </div>
  );

  const getEventMeta = (h) => {
    const map = {
      ISSUED: { icon: <UserPlus size={13} className="text-blue-500" />, text: `Issued to ${h.employee_name} (${h.emp_code})` },
      TRANSFER: { icon: <ArrowRightLeft size={13} className="text-yellow-500" />, text: `Transferred from ${h.from_emp_code} to ${h.to_emp_code}` },
      RETURNED: { icon: <RotateCcw size={13} className="text-secondary" />, text: "Returned to Inventory" },
      GARBAGE: { icon: <Trash2 size={13} className="text-red-500" />, text: "Marked as Garbage" },
    };
    return map[h.event_type] || { icon: <Settings size={13} className="accent" />, text: h.description || "System update" };
  };

  const fields = [
    ["asset_code", "Asset Code"], ["make", "Make"], ["model", "Model"],
    ["serial_no", "Serial No"], ["po_no", "PO No"], ["invoice_no", "Invoice No"],
    ["invoice_date", "Invoice Date", "date"], ["amount", "Amount", "number"],
    ["vendor", "Vendor"], ["warranty_years", "Warranty (Years)", "number"],
    ["warranty_start", "Warranty Start", "date"], ["warranty_end", "Warranty End", "date"],
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-primary">Asset {isEdit ? "Edit" : "Details"}</h2>
          <span className="inline-block mt-1 px-2.5 py-0.5 text-xs rounded-md accent-bg accent font-medium">
            {form?.asset_code}
          </span>
        </div>
        <div className="flex gap-2">
          <button onClick={() => router.push("/dashboard/assets")} className="px-3 py-2 rounded-lg surface border border-default flex items-center gap-2 text-sm text-secondary hover:surface-muted transition-colors">
            <ArrowLeft size={15} /> Back
          </button>
          {!isEdit && (userRole === "admin" || userRole === "manager") && (
            <button onClick={() => router.push(`/dashboard/assets/${id}?mode=edit`)} className="px-3 py-2 rounded-lg gradient-accent text-white text-sm font-medium flex items-center gap-2 hover:opacity-90 transition-opacity">
              <Edit size={15} /> Edit
            </button>
          )}

        </div>
      </div>

      {/* Detail Form */}
      <form onSubmit={onSubmit} className="surface border border-default rounded-xl p-5 grid grid-cols-1 md:grid-cols-3 gap-4">
        {fields.map(([name, label, type = "text"]) => (
          <div key={name} className="space-y-1">
            <label className="text-xs font-medium text-secondary">{label}</label>
            <input
              type={type} name={name} disabled={!isEdit}
              value={form?.[name] || ""} onChange={onChange}
              className={`w-full px-3 py-2 rounded-lg text-sm border transition-all ${
                isEdit ? "surface border-default focus:ring-2 focus:ring-accent-soft" : "surface-muted border-default text-secondary cursor-not-allowed"
              }`}
            />
          </div>
        ))}
      </form>

      {/* History */}
      <div className="surface border border-default rounded-xl p-5">
        <h3 className="text-sm font-semibold text-primary mb-4">Asset Usage History</h3>
        {history.length === 0 ? (
          <p className="text-secondary text-sm">No usage history found.</p>
        ) : (
          <div className="space-y-3">
            {history.map((h, idx) => {
              const { icon, text } = getEventMeta(h);
              return (
                <div key={idx} className="flex items-start gap-3 p-3 rounded-lg surface-muted">
                  <div className="mt-0.5">{icon}</div>
                  <div className="flex-1">
                    <p className="text-sm text-primary">{text}</p>
                    <p className="text-xs text-secondary mt-0.5">
                      {new Date(h.event_date).toLocaleString()}
                      {h.performed_by && ` • ${h.performed_by}`}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Software */}
      <div className="surface border border-default rounded-xl p-5">
        <h3 className="text-sm font-semibold text-primary mb-4">Installed Software</h3>
        {userRole === "admin" && (
          <div className="flex gap-2 mb-4">
            <select
              value={selectedSoftware} onChange={(e) => setSelectedSoftware(e.target.value)}
              className="surface border border-default px-3 py-2 rounded-lg flex-1 text-sm text-primary"
            >
              <option value="">Select Software</option>
              {softwareList.map(s => (
                <option key={s.id} value={s.id}>
                  {s.name} {s.version || ""} • {s.vendor || ""} • KEY: ****{s.license_key ? s.license_key.slice(-4) : "----"}
                </option>
              ))}
            </select>
            <button onClick={assignSoftware} className="gradient-accent text-white px-3 py-2 rounded-lg flex items-center gap-1.5 text-sm font-medium hover:opacity-90 transition-opacity">
              <Plus size={15}/> Assign
            </button>
          </div>
        )}
        {assignedSoftware.length === 0 ? (
          <p className="text-secondary text-sm">No software assigned</p>
        ) : (
          <div className="space-y-2">
            {assignedSoftware.map(s => (
              <div key={s.assignment_id} className="flex justify-between items-center surface-muted p-3 rounded-lg">
                <div>
                  <div className="text-sm font-medium text-primary">{s.name} {s.version}</div>
                  <div className="text-xs text-secondary">{s.vendor} • {s.license_type}</div>
                </div>
                {userRole === "admin" && (
                  <button onClick={() => removeSoftware(s.assignment_id)} className="text-danger hover:text-red-400 transition-colors p-1">
                    <X size={15}/>
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>


      {/* Save button */}
      {isEdit && (
        <div className="sticky bottom-4 flex justify-end">
          <button onClick={onSubmit} disabled={saving} className="px-5 py-2.5 rounded-lg gradient-accent text-white text-sm font-medium flex items-center gap-2 shadow-lg disabled:opacity-50 hover:opacity-90 transition-opacity">
            <Save size={15} /> {saving ? "Saving…" : "Save Changes"}
          </button>
        </div>
      )}

      {msg && (
        <div className={`p-3 rounded-lg text-sm ${msg.includes("success") ? "accent-bg accent" : "text-danger bg-red-50 dark:bg-red-900/20"}`}>
          {msg}
        </div>
      )}
    </div>
  );
}