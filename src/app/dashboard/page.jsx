// src/app/dashboard/page.jsx

"use client";

import {
  Package,
  UserPlus,
  Archive,
  Trash2,
  TrendingUp,
  History,
  PlusSquare,
  FileText,
  ArrowRight,
} from "lucide-react";
import { motion } from "framer-motion";
import { useEffect, useState, useMemo } from "react";
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { useRouter } from "next/navigation";

const ITEMS_PER_PAGE = 5;

const COLORS = {
  issued: "#38bdf8",
  inStock: "#22c55e",
  garbage: "#f43f5e",
};

/* ============================
   Reusable Components
============================ */

const LoadingSpinner = () => (
  <div className="flex items-center justify-center py-20">
    <div className="w-10 h-10 border-3 border-[color:var(--accent)]/30 border-t-[color:var(--accent)] rounded-full animate-spin" />
  </div>
);

const StatCard = ({ title, count, icon: Icon, gradient, index }) => (
  <motion.div
    initial={{ opacity: 0, y: 16 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.3, delay: index * 0.08 }}
    className="relative overflow-hidden rounded-xl surface border border-default"
  >
    <div className="p-5 flex items-center gap-4">
      <div className={`p-3 rounded-lg bg-gradient-to-br ${gradient} text-white`}>
        <Icon size={20} />
      </div>
      <div>
        <p className="text-xs text-secondary font-medium uppercase tracking-wide">{title}</p>
        <p className="text-2xl font-bold text-primary mt-0.5">{count}</p>
      </div>
    </div>
  </motion.div>
);

const QuickAction = ({ icon: Icon, label, href, onClick }) => (
  <button
    onClick={onClick}
    className="flex items-center gap-3 px-4 py-3 rounded-xl surface border border-default hover:surface-muted transition-colors group w-full text-left"
  >
    <div className="p-2 rounded-lg accent-bg">
      <Icon size={16} className="accent" />
    </div>
    <span className="text-sm text-primary font-medium flex-1">{label}</span>
    <ArrowRight size={14} className="text-secondary group-hover:accent transition-colors" />
  </button>
);

const ActivityItem = ({ description, createdAt }) => (
  <div className="flex items-start gap-3 py-3 border-b border-default last:border-0">
    <div className="w-1.5 h-1.5 rounded-full bg-[var(--accent)] mt-2 shrink-0" />
    <div className="flex-1 min-w-0">
      <p className="text-sm text-primary truncate">{description}</p>
      <p className="text-xs text-secondary mt-0.5">
        {new Date(createdAt).toLocaleString()}
      </p>
    </div>
  </div>
);

const PaginationControls = ({ currentPage, totalPages, onPageChange }) => {
  if (totalPages <= 1) return null;
  return (
    <div className="flex items-center justify-between mt-3 pt-3 border-t border-default">
      <button
        disabled={currentPage === 1}
        onClick={() => onPageChange(currentPage - 1)}
        className="px-3 py-1 rounded-lg text-xs text-secondary hover:surface-muted transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
      >
        Previous
      </button>
      <span className="text-xs text-secondary">
        {currentPage} / {totalPages}
      </span>
      <button
        disabled={currentPage === totalPages}
        onClick={() => onPageChange(currentPage + 1)}
        className="px-3 py-1 rounded-lg text-xs text-secondary hover:surface-muted transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
      >
        Next
      </button>
    </div>
  );
};

// Custom Legend for Pie Chart
const CustomLegend = ({ payload }) => (
  <div className="flex flex-wrap justify-center gap-4 mt-2">
    {payload.map((entry, index) => (
      <div key={index} className="flex items-center gap-1.5">
        <div
          className="w-2.5 h-2.5 rounded-full"
          style={{ backgroundColor: entry.color }}
        />
        <span className="text-xs text-secondary">{entry.value}</span>
      </div>
    ))}
  </div>
);

/* ============================
   Main Dashboard
============================ */
export default function Dashboard() {
  const router = useRouter();
  const [stats, setStats] = useState(null);
  const [history, setHistory] = useState([]);
  const [userRole, setUserRole] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [statsRes, historyRes, meRes] = await Promise.all([
          fetch("/api/dashboard/stats", { credentials: "include" }),
          fetch("/api/history?limit=50", { credentials: "include" }),
          fetch("/api/auth/me", { credentials: "include" }),
        ]);

        if (!statsRes.ok || !historyRes.ok || !meRes.ok) {
          throw new Error("Failed to fetch data");
        }

        setStats(await statsRes.json());
        const histData = await historyRes.json();
        setHistory(histData.data || histData || []);
        const meData = await meRes.json();
        setUserRole(meData.role || "employee");
      } catch (err) {
        console.error("Dashboard load failed", err);
        setError(err.message);
      }
    };

    fetchData();
  }, []);


  const statCards = useMemo(() => [
    { title: "Total Assets", key: "totalAssets", icon: Package, gradient: "from-green-500 to-emerald-500" },
    { title: "Issued", key: "issuedAssets", icon: UserPlus, gradient: "from-blue-500 to-cyan-500" },
    { title: "In Stock", key: "inStockAssets", icon: Archive, gradient: "from-yellow-500 to-orange-500" },
    { title: "Garbage", key: "garbageAssets", icon: Trash2, gradient: "from-red-500 to-pink-500" },
  ], []);

  const pieData = useMemo(() => {
    if (!stats) return [];
    return [
      { name: "Issued", value: stats.issuedAssets, color: COLORS.issued },
      { name: "In Stock", value: stats.inStockAssets, color: COLORS.inStock },
      { name: "Garbage", value: stats.garbageAssets, color: COLORS.garbage },
    ];
  }, [stats]);

  const totalPages = Math.ceil(history.length / ITEMS_PER_PAGE);
  const paginatedHistory = useMemo(() => {
    return history.slice(
      (currentPage - 1) * ITEMS_PER_PAGE,
      currentPage * ITEMS_PER_PAGE
    );
  }, [history, currentPage]);

  if (error) {
    return (
      <div className="text-center py-8">
        <p className="text-danger">Failed to load dashboard: {error}</p>
      </div>
    );
  }

  if (!stats) return <LoadingSpinner />;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-primary">Dashboard</h2>
          <p className="text-sm text-secondary mt-0.5">Overview of assets and system status</p>
        </div>
        <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-lg accent-bg text-xs accent font-medium">
          <TrendingUp size={14} />
          System Healthy
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        {statCards.map((card, index) => (
          <StatCard
            key={card.key}
            title={card.title}
            count={stats[card.key]}
            icon={card.icon}
            gradient={card.gradient}
            index={index}
          />
        ))}
      </div>

      {/* Charts + Activity + Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Pie Chart */}
        <div className="surface border border-default rounded-xl p-5">
          <h3 className="text-sm font-semibold text-primary mb-3">Asset Distribution</h3>
          <div className="h-56 relative w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>

                <Pie
                  data={pieData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={45}
                  outerRadius={75}
                  paddingAngle={3}
                  strokeWidth={0}
                >
                  {pieData.map((entry, index) => (
                    <Cell key={index} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--surface)',
                    borderColor: 'var(--border)',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                />
                <Legend content={<CustomLegend />} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Recent Activity */}
        <div className="surface border border-default rounded-xl p-5">
          <div className="flex items-center gap-2 mb-3">
            <History size={16} className="text-secondary" />
            <h3 className="text-sm font-semibold text-primary">Recent Activity</h3>
          </div>
          <div>
            {paginatedHistory.length === 0 ? (
              <p className="text-secondary text-sm py-4 text-center">No recent activity</p>
            ) : (
              paginatedHistory.map((h) => (
                <ActivityItem
                  key={h.id}
                  description={h.description}
                  createdAt={h.created_at}
                />
              ))
            )}
          </div>
          <PaginationControls
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
          />
        </div>

        {/* Quick Actions */}
        <div className="surface border border-default rounded-xl p-5">
          <h3 className="text-sm font-semibold text-primary mb-3">Quick Actions</h3>
          <div className="space-y-2">
            {(userRole === "admin" || userRole === "manager") && (
              <>
                <QuickAction
                  icon={PlusSquare}
                  label="Register New Asset"
                  onClick={() => router.push("/dashboard/assets/new")}
                />
                <QuickAction
                  icon={FileText}
                  label="Issue Asset"
                  onClick={() => router.push("/dashboard/issues/new")}
                />
              </>
            )}
            <QuickAction
              icon={Package}
              label="View All Assets"
              onClick={() => router.push("/dashboard/assets")}
            />
            {(userRole === "admin" || userRole === "manager") && (
              <QuickAction
                icon={History}
                label="View Full History"
                onClick={() => router.push("/dashboard/history")}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}