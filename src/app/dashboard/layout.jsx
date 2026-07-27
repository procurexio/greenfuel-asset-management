"use client";

import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { motion } from "framer-motion";
import Sidebar from "@/components/Sidebar";
import ThemeToggle from "@/components/ThemeToggle";
import AuthGuard from "@/components/AuthGuard";

export default function DashboardLayout({ children }) {
  const router = useRouter();
  const pathname = usePathname();
  const [userName, setUserName] = useState("");

  useEffect(() => {
    // Enforce password change for first-time logins
    if (pathname === "/dashboard/change-password") return;

    fetch("/api/auth/me", { credentials: "include" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.must_change_password) {
          router.replace("/dashboard/change-password");
        }
        if (data?.first_name || data?.email) {
          setUserName(data.first_name || data.email?.split("@")[0] || "");
        }
      })
      .catch(() => {});
  }, [pathname, router]);

  // Get page title from pathname
  const getPageTitle = () => {
    const segments = pathname.replace("/dashboard", "").split("/").filter(Boolean);
    if (segments.length === 0) return "Overview";
    return segments[0].charAt(0).toUpperCase() + segments[0].slice(1).replace(/-/g, " ");
  };

  return (
    <AuthGuard>
      <div className="flex min-h-screen">
        <Sidebar />

        <main className="flex-1 flex flex-col overflow-hidden">
          {/* Top Bar */}
          <header className="h-14 flex items-center justify-between px-6 surface border-b border-default">
            <div className="flex items-center gap-2">
              <span className="text-sm text-secondary">
                {getPageTitle()}
              </span>
            </div>

            <div className="flex items-center gap-3">
              {userName && (
                <span className="text-sm text-secondary hidden sm:inline">
                  Hi, <span className="text-primary font-medium">{userName}</span>
                </span>
              )}
              <ThemeToggle />
            </div>
          </header>

          {/* Page Content */}
          <motion.div
            className="flex-1 p-6 overflow-y-auto"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
          >
            {children}
          </motion.div>
        </main>
      </div>
    </AuthGuard>
  );
}
