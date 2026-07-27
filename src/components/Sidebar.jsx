// src/components/Sidebar.jsx

"use client";

import { useState, useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import {
  Home,
  Package,
  FileText,
  Repeat,
  BarChart,
  Trash2,
  Archive,
  Menu,
  LogOut,
  Leaf,
  PlusSquare,
  History,
  LayoutDashboard,
  Laptop,
  Users,
  KeyRound,
  X,
} from "lucide-react";

export default function Sidebar() {

  const router = useRouter();
  const pathname = usePathname();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [userRole, setUserRole] = useState(null);

  useEffect(() => {
    setMounted(true);
    fetch("/api/auth/me", { credentials: "include" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => { if (data?.role) setUserRole(data.role); })
      .catch(() => {});
  }, []);

  // Close mobile sidebar on route change
  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  if (!mounted) return null;

  const isAdmin = userRole === "admin";
  const isAdminOrManager = isAdmin || userRole === "manager";

  /* ---------------------------
     Navigation Groups
  ---------------------------- */

  const sections = [

    {
      title: "Overview",
      items: [
        {
          name: "Dashboard",
          icon: LayoutDashboard,
          href: "/dashboard"
        }
      ]
    },

    {
      title: "Assets",
      items: [
        {
          name: "Asset Inventory",
          icon: Package,
          href: "/dashboard/assets"
        },
        ...(isAdminOrManager ? [
          {
            name: "Register Asset",
            icon: PlusSquare,
            href: "/dashboard/assets/new"
          },
        ] : []),
        {
          name: "Issues",
          icon: FileText,
          href: "/dashboard/issues"
        },
        ...(isAdminOrManager ? [
          {
            name: "Issue Asset",
            icon: FileText,
            href: "/dashboard/issues/new"
          },
          {
            name: "Transfer Request",
            icon: Repeat,
            href: "/dashboard/transfer/new"
          },
        ] : []),
        {
          name: "Transfer History",
          icon: History,
          href: "/dashboard/transfer/history"
        },
        ...(isAdminOrManager ? [
          {
            name: "Garbage",
            icon: Trash2,
            href: "/dashboard/garbage"
          }
        ] : [])
      ]
    },

    {
      title: "Software",
      items: [
        {
          name: "Software Inventory",
          icon: Laptop,
          href: "/dashboard/software"
        },
        ...(isAdminOrManager ? [
          {
            name: "Register Software",
            icon: PlusSquare,
            href: "/dashboard/software/new"
          }
        ] : [])
      ]
    },

    {
      title: "Analytics",
      items: [
        {
          name: "Reports",
          icon: BarChart,
          href: "/dashboard/reports"
        },
        {
          name: "Full History",
          icon: Archive,
          href: "/dashboard/history"
        }
      ]
    },

    ...(isAdmin ? [
      {
        title: "Administration",
        items: [
          {
            name: "User Management",
            icon: Users,
            href: "/dashboard/users"
          }
        ]
      }
    ] : [])

  ];

  const accountSection = [
    {
      name: "Change Password",
      icon: KeyRound,
      href: "/dashboard/change-password"
    },
    {
      name: "Logout",
      icon: LogOut,
      href: "/",
      logout: true
    }
  ];

  /* ---------------------------
     Navigation Handler
  ---------------------------- */

  const navigate = async (item) => {

    if (item.logout) {
      await fetch("/api/auth/logout", { method: "POST" });
      sessionStorage.removeItem("gf_login_ts");
      router.replace("/");
      return;
    }

    router.push(item.href);
  };

  /* ---------------------------
     Sidebar Content
  ---------------------------- */

  const sidebarContent = (
    <aside
      className={`
        h-screen sticky top-0 z-40
        transition-all duration-300 ease-in-out
        ${collapsed ? "w-[68px]" : "w-64"}
        surface border-r border-default
        flex flex-col
      `}
    >

      {/* Brand */}
      <div
        className={`
          flex items-center border-b border-default h-14
          ${collapsed ? "justify-center px-2" : "justify-between px-4"}
        `}
      >

        {!collapsed && (
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 rounded-lg accent-bg">
              <Leaf size={18} className="accent"/>
            </div>
            <div>
              <div className="text-sm font-bold gradient-accent bg-clip-text text-transparent leading-tight">
                Greenfuel
              </div>
              <div className="text-[10px] text-secondary leading-tight">
                Asset Management
              </div>
            </div>
          </div>
        )}

        <button
          onClick={() => setCollapsed(!collapsed)}
          className="p-1.5 rounded-lg text-secondary hover:surface-muted transition-colors"
        >
          <Menu size={16}/>
        </button>

      </div>

      {/* Navigation */}
      <div className="flex-1 overflow-y-auto py-3 px-2">

        {sections.map((section, index) => (

          <div key={index} className="mb-3">

            {!collapsed && (
              <div className="px-3 mb-1.5 text-[10px] font-semibold text-secondary uppercase tracking-wider">
                {section.title}
              </div>
            )}

            <div className="space-y-0.5">

              {section.items.map((item) => {

                const isActive =
                  pathname === item.href ||
                  (item.href !== "/dashboard" && pathname.startsWith(item.href + "/"));

                const Icon = item.icon;

                return (
                  <button
                    key={item.href}
                    onClick={() => navigate(item)}
                    title={collapsed ? item.name : undefined}
                    className={`
                      w-full flex items-center gap-2.5
                      px-3 py-2 rounded-lg
                      transition-all duration-150
                      text-[13px]
                      ${isActive
                        ? "accent-bg accent font-medium"
                        : "text-secondary hover:surface-muted"
                      }
                    `}
                  >
                    <Icon size={16} className={isActive ? "accent" : "text-secondary"} />
                    {!collapsed && (
                      <span className="flex-1 text-left truncate">{item.name}</span>
                    )}
                  </button>
                );
              })}

            </div>

          </div>

        ))}

      </div>

      {/* Account */}
      <div className="border-t border-default p-2 space-y-0.5">

        {accountSection.map((item) => {

          const Icon = item.icon;

          return (
            <button
              key={item.name}
              onClick={() => navigate(item)}
              title={collapsed ? item.name : undefined}
              className={`
                w-full flex items-center gap-2.5
                px-3 py-2 rounded-lg
                transition-colors text-[13px]
                ${item.logout
                  ? "text-danger hover:bg-red-500/10"
                  : "text-secondary hover:surface-muted"
                }
              `}
            >
              <Icon size={16}/>
              {!collapsed && (
                <span>{item.name}</span>
              )}
            </button>
          );
        })}

      </div>

      {/* Role badge */}
      {!collapsed && userRole && (
        <div className="px-3 pb-2">
          <div className="text-center text-[11px] px-3 py-1.5 rounded-lg surface-muted text-secondary">
            Logged in as <span className="accent font-medium capitalize">{userRole}</span>
          </div>
        </div>
      )}

    </aside>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <div className="hidden lg:block">
        {sidebarContent}
      </div>

      {/* Mobile toggle */}
      <button
        onClick={() => setMobileOpen(true)}
        className="lg:hidden fixed top-3 left-3 z-50 p-2 rounded-lg surface border border-default shadow-md"
      >
        <Menu size={18} />
      </button>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="absolute inset-0 bg-black/50"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative">
            {sidebarContent}
          </div>
          <button
            onClick={() => setMobileOpen(false)}
            className="absolute top-3 right-3 p-2 rounded-lg text-white"
          >
            <X size={20} />
          </button>
        </div>
      )}
    </>
  );
}
