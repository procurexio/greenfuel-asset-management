// src/app/dashboard/layout.jsx
"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { Menu, PanelLeft } from "lucide-react";
import AccessGate from "@/components/AccessGate";
import FormDialogProvider from "@/components/FormDialog";
import SessionProvider, { useSession } from "@/components/SessionProvider";
import Sidebar from "@/components/Sidebar";
import ThemeToggle from "@/components/ThemeToggle";
import ToastProvider from "@/components/Toast";
import { Loading } from "@/components/ui";

const COLLAPSED_KEY = "gf_sidebar_collapsed";
const iconButton = "size-9 items-center justify-center rounded-lg text-muted hover:bg-sunken hover:text-ink";

function Shell({ children }) {
  const pathname = usePathname();
  const { user } = useSession();
  const [collapsed, setCollapsed] = useState(false);
  const drawer = useRef(null);

  useEffect(() => setCollapsed(localStorage.getItem(COLLAPSED_KEY) === "1"), []);
  useEffect(() => drawer.current?.close(), [pathname]);

  const toggleCollapsed = () => {
    localStorage.setItem(COLLAPSED_KEY, collapsed ? "0" : "1");
    setCollapsed(!collapsed);
  };
  const name = user && ([user.first_name, user.last_name].filter(Boolean).join(" ") || user.email);

  return (
    <div className="flex min-h-screen">
      <aside className={`sticky top-0 hidden h-screen shrink-0 border-r border-line transition-[width] lg:block ${collapsed ? "w-17" : "w-62"}`}>
        <Sidebar collapsed={collapsed} />
      </aside>

      <dialog ref={drawer} aria-label="Menu" onClick={(e) => e.target === drawer.current && drawer.current.close()}
        className="m-0 h-dvh max-h-none w-72 border-r border-line p-0 text-ink lg:hidden">
        <Sidebar onNavigate={() => drawer.current.close()} />
      </dialog>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center gap-3 border-b border-line bg-surface px-4 sm:px-6">
          <button type="button" onClick={() => drawer.current.showModal()} aria-label="Open menu" className={`${iconButton} flex lg:hidden`}>
            <Menu size={20} />
          </button>
          <button type="button" onClick={toggleCollapsed} aria-expanded={!collapsed} aria-label="Toggle sidebar" className={`${iconButton} hidden lg:flex`}>
            <PanelLeft size={18} />
          </button>
          <div className="flex-1" />
          <ThemeToggle />
          {user && (
            <div className="flex items-center gap-3 border-l border-line pl-4">
              <div className="hidden text-right leading-tight sm:block">
                <p className="text-sm font-medium">{name}</p>
                <p className="text-xs text-muted capitalize">{user.role}</p>
              </div>
              <span aria-hidden className="flex size-9 items-center justify-center rounded-full bg-brand-soft text-sm font-semibold text-brand uppercase">
                {name[0]}
              </span>
            </div>
          )}
        </header>
        <main className="mx-auto w-full max-w-[1480px] flex-1 px-4 pt-6 sm:px-6 lg:px-8">
          <Suspense fallback={<Loading />}>
            <AccessGate><div className="space-y-6 pb-6">{children}</div></AccessGate>
          </Suspense>
        </main>
      </div>
    </div>
  );
}

export default function DashboardLayout({ children }) {
  return (
    <SessionProvider>
      <ToastProvider>
        <FormDialogProvider>
          <Shell>{children}</Shell>
        </FormDialogProvider>
      </ToastProvider>
    </SessionProvider>
  );
}
