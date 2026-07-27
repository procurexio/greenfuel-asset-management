// src/app/dashboard/issues/page.jsx

"use client";
import { useEffect, useState, useMemo } from "react";
import { Eye, Edit, Search, ChevronLeft, ChevronRight, FileText } from "lucide-react";
import { useRouter } from "next/navigation";

export default function AssetIssuesList() {
  const router = useRouter();
  const [issues, setIssues] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [fetching, setFetching] = useState(false);
  const [localSearch, setLocalSearch] = useState("");
  const [search, setSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [userRole, setUserRole] = useState(null);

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

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(localSearch);
      setCurrentPage(1);
    }, 600);
    return () => clearTimeout(timer);
  }, [localSearch]);

  useEffect(() => {
    const fetchIssues = async () => {
      setFetching(true);
      try {
        const res = await fetch(`/api/issues?page=${currentPage}&limit=${itemsPerPage}&search=${encodeURIComponent(search)}`, { credentials: "include" });
        if (res.status === 401) { window.location.href = "/"; return; }
        if (!res.ok) throw new Error("Failed to fetch issues");
        const result = await res.json();
        setIssues(result.data || []);
        setTotal(result.total || 0);
      } catch (err) { console.error("Failed to fetch issues", err); }
      finally {
        setLoading(false);
        setFetching(false);
      }
    };
    fetchIssues();
  }, [currentPage, itemsPerPage, search]);


  const totalPages = Math.ceil(total / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const currentItems = issues; // already paginated


  if (loading) return (
    <div className="flex items-center justify-center py-20">
      <div className="w-10 h-10 border-3 border-[color:var(--accent)]/30 border-t-[color:var(--accent)] rounded-full animate-spin" />
    </div>
  );

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-primary">Issued Assets</h2>
          <p className="text-sm text-secondary">Assets currently assigned to employees</p>
        </div>
        <div className="relative w-full md:w-64">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-secondary" />
          <input
            type="text" value={localSearch} onChange={(e) => setLocalSearch(e.target.value)}
            placeholder="Search employee, asset..."
            className="w-full pl-9 pr-3 py-2 rounded-lg surface border border-default text-sm text-primary placeholder:text-secondary focus:outline-none focus:ring-2 focus:ring-accent-soft transition-shadow"
          />
        </div>
      </div>

      {/* Results count */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-sm text-secondary">
        <div>
          Showing {total === 0 ? 0 : startIndex + 1} to {Math.min(startIndex + itemsPerPage, total)} of {total} results
        </div>
        <div className="flex items-center gap-2">
          <span>Per page:</span>
          <select value={itemsPerPage} onChange={(e) => { setItemsPerPage(Number(e.target.value)); setCurrentPage(1); }}
            className="px-2 py-1 rounded-lg surface border border-default text-primary text-sm"
          >
            {[5, 10, 25, 50].map(v => <option key={v} value={v}>{v}</option>)}
          </select>
        </div>
      </div>

      {/* Table */}
      <div className={`overflow-x-auto surface border border-default rounded-xl transition-opacity duration-200 ${fetching ? "opacity-60" : ""}`}>
        {total === 0 ? (

          <div className="p-10 text-center text-secondary h-[49px]">No issued assets found</div>
        ) : (
          <table className="min-w-full text-sm">
            <thead className="surface-muted">
              <tr>
                {["Employee", "Emp Code", "Department", "Asset Code", "Make / Model", "Serial No", "Issued On", "Actions"].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-medium text-secondary uppercase tracking-wide">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {currentItems.map((issue) => (
                <tr key={issue.id} className="border-t border-default hover:surface-muted transition-colors h-[49px]">
                  <td className="px-4 py-3 font-medium text-primary">{issue.employee_name}</td>
                  <td className="px-4 py-3 text-primary">{issue.emp_code}</td>
                  <td className="px-4 py-3 text-primary">{issue.department}</td>
                  <td className="px-4 py-3 text-primary">{issue.asset_code}</td>
                  <td className="px-4 py-3 text-primary">{issue.make_model}</td>
                  <td className="px-4 py-3 text-primary">{issue.serial_no}</td>
                  <td className="px-4 py-3 text-secondary">{new Date(issue.created_at).toLocaleDateString()}</td>
                  <td className="px-4 py-3">
                    <div className="flex gap-1.5">
                      <button
                        onClick={() => window.open(`/api/issues/${issue.id}/form`, "_blank")}
                        className="px-2.5 py-1.5 rounded-lg text-xs font-medium surface-muted border border-default text-secondary hover:text-primary transition-colors"
                      >
                        PDF
                      </button>
                      <button
                        onClick={() => router.push(`/dashboard/issues/${issue.id}?mode=view`)}
                        className="px-2.5 py-1.5 rounded-lg text-xs font-medium surface-muted border border-default text-secondary hover:text-primary transition-colors flex items-center gap-1"
                      >
                        <Eye size={12} /> View
                      </button>
                      {(userRole === "admin" || userRole === "manager") && (
                        <button
                          onClick={() => router.push(`/dashboard/issues/${issue.id}?mode=edit`)}
                          className="px-2.5 py-1.5 rounded-lg text-xs font-medium gradient-accent text-white flex items-center gap-1"
                        >
                          <Edit size={12} /> Edit
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {itemsPerPage - currentItems.length > 0 && Array.from({ length: itemsPerPage - currentItems.length }).map((_, idx) => (
                <tr key={`empty-${idx}`} className="border-t border-default h-[49px]">
                  <td colSpan={8} className="px-4 py-3">&nbsp;</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Pagination */}
      {total > 0 && totalPages > 1 && (
        <div className="flex items-center justify-between">
          <span className="text-sm text-secondary">Page {currentPage} of {totalPages}</span>
          <div className="flex items-center gap-1">
            <button onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={currentPage === 1}
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-sm surface border border-default text-secondary hover:surface-muted disabled:opacity-40 transition-colors">
              <ChevronLeft size={15} /> Prev
            </button>
            <button onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages}
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-sm surface border border-default text-secondary hover:surface-muted disabled:opacity-40 transition-colors">
              Next <ChevronRight size={15} />
            </button>
          </div>
        </div>
      )}

    </div>
  );
}