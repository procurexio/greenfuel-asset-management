// src/app/dashboard/users/page.jsx
"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Users,
  UserPlus,
  Pencil,
  Trash2,
  RefreshCw,
  X,
  CheckCircle,
  AlertCircle,
  Eye,
  EyeOff,
  UserMinus,
} from "lucide-react";
import Modal from "@/components/Modal";

/* ===========================
   Helpers
=========================== */
const ROLES = ["admin", "manager", "employee"];

const ROLE_BADGE = {
  admin:    "bg-purple-500/15 text-purple-400 border-purple-500/30",
  manager:  "bg-blue-500/15 text-blue-400 border-blue-500/30",
  employee: "bg-green-500/15 text-green-400 border-green-500/30",
};

const STATUS_BADGE = {
  active:   "bg-green-500/15 text-green-400 border-green-500/30",
  inactive: "bg-red-500/15 text-red-400 border-red-500/30",
};

function Badge({ label, className }) {
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${className}`}
    >
      {label}
    </span>
  );
}

/* ===========================
   Create / Edit Modal
=========================== */
function UserModal({ mode, user, onClose, onSaved }) {
  const isEdit = mode === "edit";

  const [form, setForm] = useState(
    isEdit
      ? {
          userId:     user.id,
          first_name: user.first_name || "",
          last_name:  user.last_name  || "",
          department: user.department || "",
          role_name:  user.role       || "employee",
          status:     user.status     || "active",
        }
      : {
          email:      "",
          first_name: "",
          last_name:  "",
          department: "",
          role_name:  "employee",
        }
  );

  const [loading,   setLoading]   = useState(false);
  const [error,     setError]     = useState("");
  const [tempPass,  setTempPass]  = useState("");
  const [showPass,  setShowPass]  = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      let res, data;
      if (isEdit) {
        res = await fetch("/api/users/update", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify(form),
        });
        data = await res.json();
        if (!res.ok) throw new Error(data.message || "Update failed");
        onSaved();
        onClose();
      } else {
        res = await fetch("/api/users/create", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify(form),
        });
        data = await res.json();
        if (!res.ok) throw new Error(data.message || "Creation failed");
        if (data.tempPassword) setTempPass(data.tempPassword);
      else { window.alert("Temporary password sent by email."); onClose(); }
        onSaved();
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // After creation, show the temp password screen
  if (tempPass) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full max-w-md surface rounded-2xl p-8 shadow-2xl border border-default"
        >
          <div className="flex flex-col items-center text-center gap-4">
            <div className="p-4 rounded-full bg-green-500/15 border border-green-500/30">
              <CheckCircle size={36} className="text-green-400" />
            </div>
            <h3 className="text-xl font-bold text-primary">User Created!</h3>
            <p className="text-secondary text-sm">
              The account was created. Email failed. Please share the temporary password below manually.
            </p>

            <div className="w-full bg-[color:var(--surface-muted)] rounded-xl p-4 border border-default">
              <p className="text-xs text-secondary mb-1">Temporary Password</p>
              <div className="flex items-center gap-2">
                <span className="font-mono text-primary text-lg flex-1 break-all">
                  {showPass ? tempPass : "•".repeat(tempPass.length)}
                </span>
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  className="text-secondary hover:accent transition"
                >
                  {showPass ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <p className="text-xs text-secondary">
              The user will be prompted to change this password on first login.
            </p>

            <button
              onClick={onClose}
              className="w-full py-3 rounded-xl gradient-accent text-white font-semibold hover:opacity-90 transition"
            >
              Done
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-lg surface rounded-2xl shadow-2xl border border-default overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-default">
          <h3 className="text-lg font-semibold text-primary">
            {isEdit ? "Edit User" : "Create New User"}
          </h3>
          <button onClick={onClose} className="text-secondary hover:accent transition">
            <X size={20} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="flex items-center gap-2 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
              <AlertCircle size={16} className="shrink-0" />
              {error}
            </div>
          )}

          {!isEdit && (
            <div>
              <label className="block text-sm text-secondary mb-1">Email *</label>
              <input
                type="email"
                name="email"
                value={form.email}
                onChange={handleChange}
                required
                className="w-full px-4 py-3 rounded-xl surface-muted border border-default text-primary focus:ring-2 focus:ring-[color:var(--accent)]/50 focus:outline-none"
                placeholder="user@greenfuelenergy.in"
              />
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-secondary mb-1">First Name</label>
              <input
                type="text"
                name="first_name"
                value={form.first_name}
                onChange={handleChange}
                className="w-full px-4 py-3 rounded-xl surface-muted border border-default text-primary focus:ring-2 focus:ring-[color:var(--accent)]/50 focus:outline-none"
                placeholder="Aman"
              />
            </div>
            <div>
              <label className="block text-sm text-secondary mb-1">Last Name</label>
              <input
                type="text"
                name="last_name"
                value={form.last_name}
                onChange={handleChange}
                className="w-full px-4 py-3 rounded-xl surface-muted border border-default text-primary focus:ring-2 focus:ring-[color:var(--accent)]/50 focus:outline-none"
                placeholder="Bhatt"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm text-secondary mb-1">Department</label>
            <input
              type="text"
              name="department"
              value={form.department}
              onChange={handleChange}
              className="w-full px-4 py-3 rounded-xl surface-muted border border-default text-primary focus:ring-2 focus:ring-[color:var(--accent)]/50 focus:outline-none"
              placeholder="IT / Operations / Finance …"
            />
          </div>

          <div>
            <label className="block text-sm text-secondary mb-1">Role *</label>
            <select
              name="role_name"
              value={form.role_name}
              onChange={handleChange}
              required
              className="w-full px-4 py-3 rounded-xl surface-muted border border-default text-primary focus:ring-2 focus:ring-[color:var(--accent)]/50 focus:outline-none"
            >
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {r.charAt(0).toUpperCase() + r.slice(1)}
                </option>
              ))}
            </select>
          </div>

          {isEdit && (
            <div>
              <label className="block text-sm text-secondary mb-1">Status</label>
              <select
                name="status"
                value={form.status}
                onChange={handleChange}
                className="w-full px-4 py-3 rounded-xl surface-muted border border-default text-primary focus:ring-2 focus:ring-[color:var(--accent)]/50 focus:outline-none"
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
          )}

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-3 rounded-xl border border-default text-secondary hover:surface-muted transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 py-3 rounded-xl gradient-accent text-white font-semibold hover:opacity-90 transition disabled:opacity-50"
            >
              {loading ? "Saving…" : isEdit ? "Save Changes" : "Create User"}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}

/* ===========================
   Reset Password Modal
=========================== */
function ResetPasswordModal({ user, onClose }) {
  const [loading,  setLoading]  = useState(false);
  const [error,    setError]    = useState("");
  const [tempPass, setTempPass] = useState("");
  const [showPass, setShowPass] = useState(false);

  const handleReset = async () => {
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ userId: user.id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Reset failed");
      if (data.tempPassword) setTempPass(data.tempPassword);
      else { window.alert("Temporary password sent by email."); onClose(); }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-md surface rounded-2xl p-8 shadow-2xl border border-default"
      >
        {tempPass ? (
          <div className="flex flex-col items-center text-center gap-4">
            <div className="p-4 rounded-full bg-blue-500/15 border border-blue-500/30">
              <CheckCircle size={36} className="text-blue-400" />
            </div>
            <h3 className="text-xl font-bold text-primary">Password Reset!</h3>
            <p className="text-secondary text-sm">
              Email failed. Share the temporary password through a secure channel.
            </p>
            <div className="w-full bg-[color:var(--surface-muted)] rounded-xl p-4 border border-default">
              <p className="text-xs text-secondary mb-1">New Temporary Password</p>
              <div className="flex items-center gap-2">
                <span className="font-mono text-primary text-lg flex-1 break-all">
                  {showPass ? tempPass : "•".repeat(tempPass.length)}
                </span>
                <button
                  onClick={() => setShowPass((v) => !v)}
                  className="text-secondary hover:accent transition"
                >
                  {showPass ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>
            <button
              onClick={onClose}
              className="w-full py-3 rounded-xl gradient-accent text-white font-semibold hover:opacity-90 transition"
            >
              Done
            </button>
          </div>
        ) : (
          <div className="flex flex-col items-center text-center gap-4">
            <div className="p-4 rounded-full bg-yellow-500/15 border border-yellow-500/30">
              <RefreshCw size={36} className="text-yellow-400" />
            </div>
            <h3 className="text-xl font-bold text-primary">Reset Password</h3>
            <p className="text-secondary text-sm">
              This will generate a new temporary password for{" "}
              <strong>{user.email}</strong> and send it by email.
              The user will be required to change it on next login.
            </p>
            {error && (
              <div className="w-full flex items-center gap-2 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
                <AlertCircle size={16} />
                {error}
              </div>
            )}
            <div className="flex gap-3 w-full pt-2">
              <button
                onClick={onClose}
                className="flex-1 py-3 rounded-xl border border-default text-secondary hover:surface-muted transition"
              >
                Cancel
              </button>
              <button
                onClick={handleReset}
                disabled={loading}
                className="flex-1 py-3 rounded-xl bg-yellow-500 text-white font-semibold hover:bg-yellow-600 transition disabled:opacity-50"
              >
                {loading ? "Resetting…" : "Reset Password"}
              </button>
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
}

/* ===========================
   Main Page
=========================== */
export default function UsersPage() {
  const [users,       setUsers]       = useState([]);
  const [total,       setTotal]       = useState(0);
  const [currentUser, setCurrentUser] = useState(null);
  const [loading,     setLoading]     = useState(true);
  const [fetching,    setFetching]    = useState(false);
  const [error,       setError]       = useState("");
  const [modal,       setModal]       = useState(null); // { type: 'create'|'edit'|'reset', user? }
  
  // Pagination & Search states
  const [localSearch, setLocalSearch] = useState("");
  const [search,      setSearch]      = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  // Custom confirm modals
  const [confirmModal, setConfirmModal] = useState({ open: false, type: "", user: null });
  const [actionLoading, setActionLoading] = useState(false);

  const fetchCurrentUser = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { credentials: "include" });
      if (res.ok) {
        const data = await res.json();
        setCurrentUser(data);
      }
    } catch (err) {
      console.error("Failed to load user profile", err);
    }
  }, []);

  const fetchUsers = useCallback(async () => {
    setFetching(true);
    setError("");
    try {
      const res = await fetch(`/api/users/list?page=${currentPage}&limit=${itemsPerPage}&search=${encodeURIComponent(search)}`, { credentials: "include" });
      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.message || "Failed to load users");
      }
      const result = await res.json();
      setUsers(result.data || []);
      setTotal(result.total || 0);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
      setFetching(false);
    }
  }, [currentPage, itemsPerPage, search]);

  useEffect(() => {
    fetchCurrentUser();
  }, [fetchCurrentUser]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(localSearch);
      setCurrentPage(1);
    }, 600);
    return () => clearTimeout(timer);
  }, [localSearch]);


  const handleDeactivate = async (user) => {
    setActionLoading(true);
    try {
      const res = await fetch("/api/users/delete", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ userId: user.id, permanent: false }),
      });
      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.message);
      }
      setConfirmModal({ open: false, type: "", user: null });
      fetchUsers();
    } catch (err) {
      alert(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeletePermanent = async (user) => {
    setActionLoading(true);
    try {
      const res = await fetch("/api/users/delete", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ userId: user.id, permanent: true }),
      });
      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.message);
      }
      setConfirmModal({ open: false, type: "", user: null });
      fetchUsers();
    } catch (err) {
      alert(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const totalPages = Math.ceil(total / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;

  // Frontend auth block
  if (!loading && currentUser && currentUser.role !== "admin") {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center p-6">
        <div className="p-4 rounded-full bg-red-500/15 border border-red-500/30 mb-4">
          <AlertCircle size={48} className="text-danger" />
        </div>
        <h3 className="text-xl font-bold text-primary">Access Denied</h3>
        <p className="text-secondary mt-2 max-w-sm text-sm">
          You do not have the required administrator permissions to view or manage user accounts.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-primary">User Management</h2>
          <p className="text-sm text-secondary mt-0.5">
            Create, edit, and permanently delete user accounts
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative w-full md:w-64">
            <svg
              className="absolute left-3 top-1/2 -translate-y-1/2 text-secondary w-4 h-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
            <input
              type="text"
              placeholder="Search users..."
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 rounded-lg surface border border-default text-sm text-primary placeholder:text-secondary focus:outline-none focus:ring-2 focus:ring-accent-soft transition-shadow"
            />
          </div>
          <button
            onClick={() => setModal({ type: "create" })}
            className="flex items-center gap-2 px-4 py-2 rounded-lg gradient-accent text-white text-sm font-medium hover:opacity-90 transition shadow-md whitespace-nowrap"
          >
            <UserPlus size={16} />
            Add User
          </button>
        </div>
      </div>

      {/* Table */}
      <div className={`surface border border-default rounded-xl overflow-hidden transition-opacity duration-200 ${fetching ? "opacity-60" : ""}`}>
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="w-10 h-10 border-3 border-[color:var(--accent)]/30 border-t-[color:var(--accent)] rounded-full animate-spin" />
          </div>
        ) : error ? (
          <div className="flex items-center gap-3 p-6 text-red-400">
            <AlertCircle size={20} />
            <span>{error}</span>
          </div>
        ) : users.length === 0 ? (
          <>
            <div className="flex flex-col items-center justify-center py-20 text-secondary h-[61px]">
              <Users size={48} className="opacity-20 mb-4" />
              <p>No users found.</p>
            </div>
            {Array.from({ length: itemsPerPage - 1 }).map((_, idx) => (
              <div key={`empty-${idx}`} className="border-t border-default h-[61px]" />
            ))}
          </>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="surface-muted border-b border-default">
                <tr>
                  {["Name", "Email", "Role", "Department", "Status", "Actions"].map(
                    (h) => (
                      <th
                        key={h}
                        className="px-6 py-3.5 text-left text-xs font-semibold text-secondary uppercase tracking-wider"
                      >
                        {h}
                      </th>
                    )
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-[color:var(--border)]">
                {users.map((user) => {
                  const isSelf = currentUser && user.id === currentUser.id;
                  return (
                    <tr key={user.id} className="hover:surface-muted transition-colors h-[61px]">
                      <td className="px-6 py-4 text-primary font-medium">
                        {user.first_name || user.last_name
                          ? `${user.first_name || ""} ${user.last_name || ""}`.trim()
                          : "—"}
                        {user.must_change_password ? (
                          <span className="ml-2 text-xs text-yellow-400 font-normal">(temp password)</span>
                        ) : null}
                        {isSelf && (
                          <span className="ml-2 text-xs px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-normal">You</span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-secondary">{user.email}</td>
                      <td className="px-6 py-4">
                        <Badge
                          label={user.role.charAt(0).toUpperCase() + user.role.slice(1)}
                          className={ROLE_BADGE[user.role] || ""}
                        />
                      </td>
                      <td className="px-6 py-4 text-secondary">{user.department || "—"}</td>
                      <td className="px-6 py-4">
                        <Badge
                          label={user.status.charAt(0).toUpperCase() + user.status.slice(1)}
                          className={STATUS_BADGE[user.status] || ""}
                        />
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => setModal({ type: "edit", user })}
                            title="Edit User"
                            className="p-1.5 rounded-lg text-secondary hover:accent transition"
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            onClick={() => setModal({ type: "reset", user })}
                            title="Reset password"
                            className="p-1.5 rounded-lg text-secondary hover:text-blue-400 transition"
                          >
                            <RefreshCw size={15} />
                          </button>
                          
                          {/* Disable deactivation and deletion for self to prevent lock-outs */}
                          {!isSelf && (
                            <>
                              {user.status === "active" && (
                                <button
                                  onClick={() => setConfirmModal({ open: true, type: "deactivate", user })}
                                  title="Deactivate Account"
                                  className="p-1.5 rounded-lg text-secondary hover:text-orange-400 transition"
                                >
                                  <UserMinus size={15} />
                                </button>
                              )}
                              <button
                                  onClick={() => setConfirmModal({ open: true, type: "delete", user })}
                                  title="Delete Permanently"
                                  className="p-1.5 rounded-lg text-secondary hover:text-red-400 transition"
                              >
                                <Trash2 size={15} />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {itemsPerPage - users.length > 0 && Array.from({ length: itemsPerPage - users.length }).map((_, idx) => (
                  <tr key={`empty-${idx}`} className="border-t border-default h-[61px]">
                    <td colSpan={6} className="px-6 py-4">&nbsp;</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Pagination Footer */}
      {!loading && total > 0 && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-sm pt-2">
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

          {totalPages > 1 && (
            <div className="flex items-center gap-1">
              <button
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="px-3 py-1.5 rounded-lg surface border border-default text-secondary hover:surface-muted disabled:opacity-40 transition-colors"
              >
                Prev
              </button>
              <span className="text-secondary px-2">Page {currentPage} of {totalPages}</span>
              <button
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                className="px-3 py-1.5 rounded-lg surface border border-default text-secondary hover:surface-muted disabled:opacity-40 transition-colors"
              >
                Next
              </button>
            </div>
          )}
        </div>
      )}


      {/* User Actions Confirmation Modal */}
      <Modal
        open={confirmModal.open}
        onClose={() => setConfirmModal({ open: false, type: "", user: null })}
        title={confirmModal.type === "deactivate" ? "Deactivate User Account" : "Permanently Delete User Account"}
      >
        <div className="space-y-4">
          <div className={`flex items-start gap-3 p-3 rounded-lg ${confirmModal.type === 'deactivate' ? 'bg-orange-500/10 border border-orange-500/20' : 'bg-red-500/10 border border-red-500/20'}`}>
            <AlertCircle size={18} className={confirmModal.type === 'deactivate' ? 'text-orange-400 shrink-0 mt-0.5' : 'text-danger shrink-0 mt-0.5'} />
            <p className={`text-sm ${confirmModal.type === 'deactivate' ? 'text-orange-400' : 'text-danger'}`}>
              {confirmModal.type === "deactivate" 
                ? `Are you sure you want to deactivate ${confirmModal.user?.email}? They will no longer be able to log in.`
                : `Are you sure you want to permanently delete ${confirmModal.user?.email}? All their record metadata will be permanently removed. This action CANNOT be undone.`
              }
            </p>
          </div>
          <div className="flex gap-3 pt-2">
            <button
              onClick={() => setConfirmModal({ open: false, type: "", user: null })}
              className="flex-1 py-2.5 rounded-lg border border-default text-secondary hover:surface-muted transition-colors text-sm"
            >
              Cancel
            </button>
            <button
              onClick={() => {
                if (confirmModal.type === "deactivate") {
                  handleDeactivate(confirmModal.user);
                } else {
                  handleDeletePermanent(confirmModal.user);
                }
              }}
              disabled={actionLoading}
              className={`flex-1 py-2.5 rounded-lg text-white font-medium hover:opacity-90 transition-opacity text-sm disabled:opacity-50 flex items-center justify-center gap-2 ${
                confirmModal.type === "deactivate" ? "bg-orange-500" : "bg-red-500"
              }`}
            >
              {actionLoading ? "Processing..." : confirmModal.type === "deactivate" ? "Deactivate Account" : "Delete Permanently"}
            </button>
          </div>
        </div>
      </Modal>

      {/* Modals */}
      <AnimatePresence>
        {modal?.type === "create" && (
          <UserModal
            mode="create"
            onClose={() => setModal(null)}
            onSaved={fetchUsers}
          />
        )}
        {modal?.type === "edit" && (
          <UserModal
            mode="edit"
            user={modal.user}
            onClose={() => setModal(null)}
            onSaved={fetchUsers}
          />
        )}
        {modal?.type === "reset" && (
          <ResetPasswordModal
            user={modal.user}
            onClose={() => setModal(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
