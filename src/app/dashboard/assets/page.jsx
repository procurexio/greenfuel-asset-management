// src/app/dashboard/assets/page.jsx

"use client";

import { useEffect, useMemo, useState, useCallback } from "react";
import { motion } from "framer-motion";
import {
  Eye, Edit, UserPlus, ArrowRightLeft, Trash2, RotateCcw,
  Search, ChevronLeft, ChevronRight, Download, AlertTriangle,
} from "lucide-react";
import { useRouter } from "next/navigation";
import Modal from "@/components/Modal";

/* ============================
   Reusable Components
============================ */

const StatusBadge = ({ status }) => {
  const styles = {
    IN_STOCK: "bg-green-500/15 text-green-500 border-green-500/30",
    ISSUED: "bg-blue-500/15 text-blue-500 border-blue-500/30",
    GARBAGE: "bg-red-500/15 text-red-500 border-red-500/30",
  };

  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium border ${styles[status] || ""}`}>
      {status.replace("_", " ")}
    </span>
  );
};

const FilterChip = ({ active, label, count, onClick }) => (
  <button
    onClick={onClick}
    className={`
      px-3 py-1.5 rounded-lg text-xs font-medium border transition-all
      ${active
        ? "accent-bg accent border-[color:var(--accent)]/30"
        : "surface-muted text-secondary border-default hover:surface"
      }
    `}
  >
    {label}
    <span className="ml-1.5 opacity-60">({count})</span>
  </button>
);

const ActionBtn = ({ onClick, icon: Icon, label, variant = "default" }) => {
  const variants = {
    default: "text-secondary hover:text-primary",
    primary: "text-[var(--accent)] hover:text-[var(--accent-strong)]",
    info: "text-blue-500 hover:text-blue-400",
    danger: "text-red-500 hover:text-red-400",
    warning: "text-yellow-500 hover:text-yellow-400",
    secondary: "text-secondary hover:text-primary",
  };

  return (
    <button
      onClick={(e) => { e.stopPropagation(); onClick(); }}
      className={`px-2.5 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1 transition-colors surface-muted border border-default hover:shadow-sm ${variants[variant]}`}
    >
      <Icon size={13} /> {label}
    </button>
  );
};

const LoadingSpinner = () => (
  <div className="flex items-center justify-center py-20">
    <div className="w-10 h-10 border-3 border-[color:var(--accent)]/30 border-t-[color:var(--accent)] rounded-full animate-spin" />
  </div>
);

/* ============================
   Main Page
============================ */
export default function AssetsPage() {
  const router = useRouter();
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [state, setState] = useState({ loading: true, error: "" });
  const [fetching, setFetching] = useState(false);
  const [userRole, setUserRole] = useState(null);
  const [statusFilter, setStatusFilter] = useState("ALL");
  
  // Search states
  const [localSearch, setLocalSearch] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [downloadLoading, setDownloadLoading] = useState(false);

  const [returnModal, setReturnModal] = useState({ open: false, row: null });
  const [returnLoading, setReturnLoading] = useState(false);
  const [garbageModal, setGarbageModal] = useState({ open: false, row: null });
  const [garbageReason, setGarbageReason] = useState("");
  const [garbageLoading, setGarbageLoading] = useState(false);
  const [deleteModal, setDeleteModal] = useState({ open: false, row: null });
  const [deleteLoading, setDeleteLoading] = useState(false);


  // Stats count state for filter chips
  const [counts, setCounts] = useState({
    ALL: 0,
    IN_STOCK: 0,
    ISSUED: 0,
    GARBAGE: 0,
  });

  // Fetch current user details once on mount
  useEffect(() => {
    fetch("/api/auth/me", { credentials: "include" })
      .then((r) => {
        if (r.status === 401) { window.location.href = "/"; return null; }
        return r.json();
      })
      .then((data) => {
        if (data) setUserRole(data.role);
      })
      .catch(() => {});
  }, []);

  // Fetch counts from dashboard stats API to keep filter counts accurate
  const fetchCounts = useCallback(async () => {
    try {
      const res = await fetch("/api/dashboard/stats", { credentials: "include" });
      if (res.ok) {
        const stats = await res.json();
        setCounts({
          ALL: stats.totalAssets || 0,
          IN_STOCK: stats.inStockAssets || 0,
          ISSUED: stats.issuedAssets || 0,
          GARBAGE: stats.garbageAssets || 0,
        });
      }
    } catch (err) {
      console.error("Failed to load asset stats", err);
    }
  }, []);

  useEffect(() => {
    fetchCounts();
  }, [fetchCounts]);

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearchTerm(localSearch);
      setCurrentPage(1); // Reset page to 1 on search
    }, 600);
    return () => clearTimeout(timer);
  }, [localSearch]);

  // Main data fetcher
  const fetchAssets = useCallback(async () => {
    setFetching(true);
    try {
      const res = await fetch(
        `/api/assets?page=${currentPage}&limit=${itemsPerPage}&search=${encodeURIComponent(
          searchTerm
        )}&status=${statusFilter}`,
        { credentials: "include" }
      );
      if (res.status === 401) { window.location.href = "/"; return; }
      if (!res.ok) throw new Error("Failed to load assets");
      const result = await res.json();
      setRows(result.data || []);
      setTotal(result.total || 0);
      setState({ loading: false, error: "" });
    } catch (err) {
      setState({ loading: false, error: err.message });
    } finally {
      setFetching(false);
    }
  }, [currentPage, itemsPerPage, searchTerm, statusFilter]);

  useEffect(() => {
    fetchAssets();
  }, [fetchAssets]);


  // Reset page when filter status changes
  useEffect(() => {
    setCurrentPage(1);
  }, [statusFilter]);

  const totalPages = Math.ceil(total / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedRows = rows; // Already paginated from server


  // Return handler
  const handleReturn = async () => {
    const row = returnModal.row;
    if (!row?.issue_id) return;
    setReturnLoading(true);
    try {
      const res = await fetch(`/api/issues/${row.issue_id}/return`, {
        method: "POST", credentials: "include",
      });
      if (res.ok) {
        setRows(prev => prev.map(r =>
          r.id === row.id ? { ...r, status: "IN_STOCK", issue_id: null } : r
        ));
        setReturnModal({ open: false, row: null });
      } else {
        alert("Failed to return asset");
      }
    } catch {
      alert("Failed to return asset");
    } finally {
      setReturnLoading(false);
    }
  };

  // Garbage handler
  const handleGarbage = async () => {
    const row = garbageModal.row;
    if (!row) return;
    setGarbageLoading(true);
    try {
      const res = await fetch(`/api/assets/${row.id}/garbage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ reason: garbageReason }),
      });
      if (res.ok) {
        setRows(prev => prev.map(r =>
          r.id === row.id ? { ...r, status: "GARBAGE" } : r
        ));
        setGarbageModal({ open: false, row: null });
        setGarbageReason("");
      } else {
        alert("Failed to mark as garbage");
      }
    } catch {
      alert("Failed to mark as garbage");
    } finally {
      setGarbageLoading(false);
    }
  };

  // Delete permanent handler
  const handleDeletePermanent = async () => {
    const row = deleteModal.row;
    if (!row) return;
    setDeleteLoading(true);
    try {
      const res = await fetch(`/api/assets/${row.id}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (res.ok) {
        setRows(prev => prev.filter(r => r.id !== row.id));
        setDeleteModal({ open: false, row: null });
        fetchCounts(); // Update top bar stats
      } else {
        const d = await res.json();
        alert(d.message || "Failed to permanently delete asset");
      }
    } catch {
      alert("Failed to permanently delete asset");
    } finally {
      setDeleteLoading(false);
    }
  };


  // Download report
  const downloadReport = async () => {
    setDownloadLoading(true);
    try {
      const res = await fetch("/api/reports?type=assets", { credentials: "include" });
      if (!res.ok) { alert("Failed to generate report"); return; }
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url; a.download = "assets-report.csv"; a.click();
      window.URL.revokeObjectURL(url);
    } catch {
      alert("Failed to generate report");
    } finally {
      setDownloadLoading(false);
    }
  };

  const getActions = (row) => {
    const isAdminOrManager = userRole === "admin" || userRole === "manager";
    const actions = [
      { onClick: () => router.push(`/dashboard/assets/${row.id}?mode=view`), icon: Eye, label: "View", variant: "default" },
    ];
    if (row.status !== "GARBAGE" && isAdminOrManager) {
      actions.push({ onClick: () => router.push(`/dashboard/assets/${row.id}?mode=edit`), icon: Edit, label: "Edit", variant: "primary" });
    }
    if (row.status === "IN_STOCK" && isAdminOrManager) {
      actions.push(
        { onClick: () => router.push(`/dashboard/issues/new?asset=${row.asset_code}`), icon: UserPlus, label: "Issue", variant: "info" },
        { onClick: () => setGarbageModal({ open: true, row }), icon: Trash2, label: "Garbage", variant: "danger" },
      );
    }
    if (row.status === "ISSUED" && isAdminOrManager) {
      actions.push(
        { onClick: () => router.push(`/dashboard/transfer/new?asset=${row.asset_code}`), icon: ArrowRightLeft, label: "Transfer", variant: "warning" },
        { onClick: () => setReturnModal({ open: true, row }), icon: RotateCcw, label: "Return", variant: "secondary" },
      );
    }
    if (row.status === "GARBAGE" && userRole === "admin") {
      actions.push(
        { onClick: () => setDeleteModal({ open: true, row }), icon: Trash2, label: "Delete Permanently", variant: "danger" }
      );
    }
    return actions;
  };



  const filters = [
    { key: "ALL", label: "All" },
    { key: "IN_STOCK", label: "In Stock" },
    { key: "ISSUED", label: "Issued" },
    { key: "GARBAGE", label: "Garbage" },
  ];

  if (state.loading) return <LoadingSpinner />;
  if (state.error) return <p className="text-danger text-center py-8">{state.error}</p>;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-primary">Asset Inventory</h2>
          <p className="text-sm text-secondary">View and manage all registered assets</p>
        </div>
        <button
          onClick={downloadReport}
          disabled={downloadLoading}
          className="px-4 py-2 rounded-lg text-sm font-medium gradient-accent text-white hover:opacity-90 transition-opacity flex items-center gap-2 disabled:opacity-50 shadow-md"
        >
          <Download size={15} />
          {downloadLoading ? "Generating..." : "Download Report"}
        </button>
      </div>

      {/* Filters + Search */}
      <div className="flex flex-col lg:flex-row gap-3 lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-2">
          {filters.map((f) => (
            <FilterChip
              key={f.key}
              active={statusFilter === f.key}
              label={f.label}
              count={counts[f.key]}
              onClick={() => setStatusFilter(f.key)}
            />
          ))}
        </div>
        <div className="relative w-full lg:w-72">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-secondary" />
          <input
            type="text"
            placeholder="Search assets..."
            value={localSearch}
            onChange={(e) => setLocalSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 rounded-lg surface border border-default text-sm text-primary placeholder:text-secondary focus:outline-none focus:ring-2 focus:ring-accent-soft transition-shadow"
          />
        </div>
      </div>

      {/* Table */}
      <div className={`overflow-x-auto surface border border-default rounded-xl transition-opacity duration-200 ${fetching ? "opacity-60" : ""}`}>
        <table className="min-w-full text-sm">
          <thead className="surface-muted">
            <tr>
              {["Asset Code", "Make / Model", "Serial No", "Vendor", "Warranty", "Status", "Actions"].map((col) => (
                <th key={col} className="px-4 py-3 text-left text-xs font-medium text-secondary uppercase tracking-wide">
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {paginatedRows.length === 0 ? (
              <>
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-secondary h-[53px]">No assets found</td>
                </tr>
                {Array.from({ length: itemsPerPage - 1 }).map((_, idx) => (
                  <tr key={`empty-${idx}`} className="border-t border-default h-[53px]">
                    <td colSpan={7} className="px-4 py-3">&nbsp;</td>
                  </tr>
                ))}
              </>
            ) : (
              <>
                {paginatedRows.map((r) => (
                  <tr key={r.id} className="border-t border-default hover:surface-muted transition-colors h-[53px]">
                    <td className="px-4 py-3 font-medium text-primary">{r.asset_code}</td>
                    <td className="px-4 py-3 text-primary">{r.make} {r.model}</td>
                    <td className="px-4 py-3 text-primary">{r.serial_no}</td>
                    <td className="px-4 py-3 text-secondary">{r.vendor || "-"}</td>
                    <td className="px-4 py-3 text-secondary">{r.warranty_years ? `${r.warranty_years} yrs` : "-"}</td>
                    <td className="px-4 py-3"><StatusBadge status={r.status} /></td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1.5">
                        {getActions(r).map((action, idx) => (
                          <ActionBtn key={idx} {...action} />
                        ))}
                      </div>
                    </td>
                  </tr>
                ))}
                {itemsPerPage - paginatedRows.length > 0 && Array.from({ length: itemsPerPage - paginatedRows.length }).map((_, idx) => (
                  <tr key={`empty-${idx}`} className="border-t border-default h-[53px]">
                    <td colSpan={7} className="px-4 py-3">&nbsp;</td>
                  </tr>
                ))}
              </>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {total > 0 && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-sm">
          <div className="flex items-center gap-2 text-secondary">
            <span>Show</span>
            <select
              value={itemsPerPage}
              onChange={(e) => { setItemsPerPage(Number(e.target.value)); setCurrentPage(1); }}
              className="px-2 py-1 rounded-lg surface border border-default text-primary text-sm"
            >
              {[5, 10, 25, 50].map(v => <option key={v} value={v}>{v}</option>)}
            </select>
            <span>• {startIndex + 1}-{Math.min(startIndex + itemsPerPage, total)} of {total}</span>
          </div>


          <div className="flex items-center gap-1">
            <button
              onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="p-1.5 rounded-lg surface border border-default disabled:opacity-40 hover:surface-muted transition-colors"
            >
              <ChevronLeft size={16} />
            </button>
            {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
              let pageNum;
              if (totalPages <= 5) pageNum = i + 1;
              else if (currentPage <= 3) pageNum = i + 1;
              else if (currentPage >= totalPages - 2) pageNum = totalPages - 4 + i;
              else pageNum = currentPage - 2 + i;
              return (
                <button
                  key={pageNum}
                  onClick={() => setCurrentPage(pageNum)}
                  className={`px-2.5 py-1 rounded-lg text-sm font-medium transition-colors ${
                    currentPage === pageNum
                      ? "gradient-accent text-white"
                      : "text-secondary hover:surface-muted"
                  }`}
                >
                  {pageNum}
                </button>
              );
            })}
            <button
              onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="p-1.5 rounded-lg surface border border-default disabled:opacity-40 hover:surface-muted transition-colors"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      )}

      {/* Return Modal */}
      <Modal
        open={returnModal.open}
        onClose={() => setReturnModal({ open: false, row: null })}
        title="Return Asset"
      >
        <div className="space-y-4">
          <p className="text-sm text-secondary">
            Are you sure you want to return <span className="text-primary font-medium">{returnModal.row?.asset_code}</span> to inventory?
          </p>
          <p className="text-xs text-secondary">
            This will mark the asset as <span className="accent font-medium">IN STOCK</span> and remove the current issue record.
          </p>
          <div className="flex gap-3 pt-2">
            <button
              onClick={() => setReturnModal({ open: false, row: null })}
              className="flex-1 py-2.5 rounded-lg border border-default text-secondary hover:surface-muted transition-colors text-sm"
            >
              Cancel
            </button>
            <button
              onClick={handleReturn}
              disabled={returnLoading}
              className="flex-1 py-2.5 rounded-lg gradient-accent text-white font-medium hover:opacity-90 transition-opacity text-sm disabled:opacity-50 flex items-center justify-center gap-2"
            >
              <RotateCcw size={14} />
              {returnLoading ? "Returning..." : "Confirm Return"}
            </button>
          </div>
        </div>
      </Modal>

      {/* Garbage Modal */}
      <Modal
        open={garbageModal.open}
        onClose={() => { setGarbageModal({ open: false, row: null }); setGarbageReason(""); }}
        title="Mark as Garbage"
      >
        <div className="space-y-4">
          <div className="flex items-start gap-3 p-3 rounded-lg bg-red-500/10 border border-red-500/20">
            <AlertTriangle size={18} className="text-danger shrink-0 mt-0.5" />
            <p className="text-sm text-danger">
              This will permanently mark <span className="font-medium">{garbageModal.row?.asset_code}</span> as garbage. This action cannot be easily undone.
            </p>
          </div>
          <div>
            <label className="block text-xs text-secondary mb-1.5">Reason / Remarks</label>
            <input
              type="text"
              value={garbageReason}
              onChange={(e) => setGarbageReason(e.target.value)}
              placeholder="Damaged, obsolete, end of life..."
              className="w-full px-3 py-2 rounded-lg surface border border-default text-sm text-primary placeholder:text-secondary focus:outline-none focus:ring-2 focus:ring-accent-soft"
            />
          </div>
          <div className="flex gap-3 pt-2">
            <button
              onClick={() => { setGarbageModal({ open: false, row: null }); setGarbageReason(""); }}
              className="flex-1 py-2.5 rounded-lg border border-default text-secondary hover:surface-muted transition-colors text-sm"
            >
              Cancel
            </button>
            <button
              onClick={handleGarbage}
              disabled={garbageLoading}
              className="flex-1 py-2.5 rounded-lg bg-red-500 text-white font-medium hover:bg-red-600 transition-colors text-sm disabled:opacity-50 flex items-center justify-center gap-2"
            >
              <Trash2 size={14} />
              {garbageLoading ? "Processing..." : "Mark as Garbage"}
            </button>
          </div>
        </div>
      </Modal>

      {/* Delete Permanent Modal */}
      <Modal
        open={deleteModal.open}
        onClose={() => setDeleteModal({ open: false, row: null })}
        title="Permanently Delete Asset"
      >
        <div className="space-y-4">
          <div className="flex items-start gap-3 p-3 rounded-lg bg-red-500/10 border border-red-500/20">
            <AlertTriangle size={18} className="text-danger shrink-0 mt-0.5" />
            <p className="text-sm text-danger font-medium">
              CRITICAL: This will permanently delete asset <span className="font-bold">{deleteModal.row?.asset_code}</span> and all its historic logs/transfers. This action CANNOT be undone.
            </p>
          </div>
          <p className="text-sm text-secondary">
            Are you sure you want to permanently delete this garbage asset?
          </p>
          <div className="flex gap-3 pt-2">
            <button
              onClick={() => setDeleteModal({ open: false, row: null })}
              className="flex-1 py-2.5 rounded-lg border border-default text-secondary hover:surface-muted transition-colors text-sm"
            >
              Cancel
            </button>
            <button
              onClick={handleDeletePermanent}
              disabled={deleteLoading}
              className="flex-1 py-2.5 rounded-lg bg-red-500 text-white font-medium hover:bg-red-600 transition-colors text-sm disabled:opacity-50 flex items-center justify-center gap-2"
            >
              <Trash2 size={14} />
              {deleteLoading ? "Deleting..." : "Permanently Delete"}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}