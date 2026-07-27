// src/app/dashboard/issues/page.jsx

"use client";
import { useEffect, useState, useMemo } from "react";
import { Eye, Edit, Search, ChevronLeft, ChevronRight, FileText } from "lucide-react";
import { useRouter } from "next/navigation";

export default function AssetIssuesList() {
  const router = useRouter();
  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [userRole, setUserRole] = useState(null);

  useEffect(() => {
    const fetchIssues = async () => {
      try {
        const [res, meRes] = await Promise.all([
          fetch("/api/issues", { credentials: "include" }),
          fetch("/api/auth/me", { credentials: "include" })
        ]);
        if (res.status === 401 || meRes.status === 401) { window.location.href = "/"; return; }
        if (!res.ok) throw new Error("Failed to fetch issues");
        setIssues(await res.json());
        const meData = await meRes.json();
        setUserRole(meData.role);
      } catch (err) { console.error("Failed to fetch issues", err); }
      finally { setLoading(false); }
    };
    fetchIssues();
  }, []);


  const filtered = useMemo(() => {
    if (!search.trim()) return issues;
    const q = search.toLowerCase();
    return issues.filter((i) =>
      [i.employee_name, i.emp_code, i.department, i.asset_code, i.serial_no]
        .join(" ").toLowerCase().includes(q)
    );
  }, [issues, search]);

  const totalPages = Math.ceil(filtered.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const currentItems = filtered.slice(startIndex, startIndex + itemsPerPage);

  useEffect(() => { setCurrentPage(1); }, [search]);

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
            type="text" value={search} onChange={(e) => setSearch(e.target.value)}
            placeholder="Search employee, asset..."
            className="w-full pl-9 pr-3 py-2 rounded-lg surface border border-default text-sm text-primary placeholder:text-secondary focus:outline-none focus:ring-2 focus:ring-accent-soft transition-shadow"
          />
        </div>
      </div>

      {/* Results count */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-sm text-secondary">
        <div>
          Showing {filtered.length === 0 ? 0 : startIndex + 1} to {Math.min(startIndex + itemsPerPage, filtered.length)} of {filtered.length} results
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
      <div className="overflow-x-auto surface border border-default rounded-xl">
        {filtered.length === 0 ? (
          <div className="p-10 text-center text-secondary">No issued assets found</div>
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
                <tr key={issue.id} className="border-t border-default hover:surface-muted transition-colors">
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
            </tbody>
          </table>
        )}
      </div>

      {/* Pagination */}
      {filtered.length > 0 && totalPages > 1 && (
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