// src/components/Sidebar.jsx
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowRightLeft, ChartColumn, ClipboardList, FilePlus2, History, KeyRound, Laptop, LayoutDashboard, LogOut, Package,
  PackagePlus, ScrollText, Trash2, Users, AppWindow,
} from "lucide-react";
import { useFormDialog } from "@/components/FormDialog";
import Brand from "@/components/Brand";
import { useSession } from "@/components/SessionProvider";
import { useToast } from "@/components/Toast";
import { canOpen } from "@/lib/access";

const SECTIONS = [
  [null, [["/dashboard", "Dashboard", LayoutDashboard]]],
  ["Assets", [
    ["/dashboard/assets", "Asset inventory", Package],
    ["/dashboard/assets/new", "Register asset", PackagePlus],
    ["/dashboard/issues", "Issued assets", ClipboardList],
    ["/dashboard/issues/new", "Issue asset", FilePlus2],
    ["/dashboard/transfer/new", "Transfer asset", ArrowRightLeft],
    ["/dashboard/transfer/history", "Transfer history", History],
    ["/dashboard/garbage", "Mark as garbage", Trash2],
  ]],
  ["Software", [
    ["/dashboard/software", "Software inventory", Laptop],
    ["/dashboard/software/new", "Register software", AppWindow],
  ]],
  ["Records", [
    ["/dashboard/reports", "Reports", ChartColumn],
    ["/dashboard/history", "Activity log", ScrollText],
  ]],
  ["Administration", [["/dashboard/users", "Users", Users]]],
];

const itemClass = (active, collapsed) =>
  `flex h-9 w-full items-center gap-3 rounded-lg text-sm transition-colors ${collapsed ? "justify-center" : "px-3"} ${
    active ? "bg-brand-soft font-medium text-brand" : "text-muted hover:bg-sunken hover:text-ink"}`;

export default function Sidebar({ collapsed = false, onNavigate }) {
  const pathname = usePathname();
  const { user, can, signOut } = useSession();
  const toast = useToast();
  const formLink = useFormDialog();

  const locked = !user || user.must_change_password;
  const sections = SECTIONS
    .map(([title, items]) => [title, locked ? [] : items.filter(([href]) => canOpen(can, href))])
    .filter(([, items]) => items.length);

  // Highlight only the closest match: "Register asset" must not also light up "Asset inventory".
  const current = sections.flatMap(([, items]) => items.map(([href]) => href))
    .filter((href) => pathname === href || (href !== "/dashboard" && pathname.startsWith(`${href}/`)))
    .sort((a, b) => b.length - a.length)[0];

  const link = ([href, label, Icon], active) => (
    <Link key={href} href={href} aria-current={active ? "page" : undefined} aria-label={collapsed ? label : undefined}
      title={collapsed ? label : undefined} className={itemClass(active, collapsed)} {...formLink(href, onNavigate)}>
      <Icon size={17} aria-hidden className="shrink-0" />
      {!collapsed && label}
    </Link>
  );

  return (
    <div className="flex h-full flex-col bg-surface">
      <div className={`flex h-16 shrink-0 items-center border-b border-line ${collapsed ? "justify-center" : "px-5"}`}>
        <Brand compact={collapsed} />
      </div>
      <nav aria-label="Main" className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
        {sections.map(([title, items]) => (
          <div key={title ?? "top"} className="space-y-0.5">
            {title && !collapsed && <p className="px-3 pb-1 text-xs font-medium text-muted">{title}</p>}
            {items.map((item) => link(item, item[0] === current))}
          </div>
        ))}
      </nav>
      <div className="space-y-0.5 border-t border-line p-3">
        {link(["/dashboard/change-password", "Change password", KeyRound], pathname === "/dashboard/change-password")}
        <button type="button" onClick={() => signOut().catch((err) => toast.error(err.message))}
          aria-label={collapsed ? "Sign out" : undefined} title={collapsed ? "Sign out" : undefined} className={itemClass(false, collapsed)}>
          <LogOut size={17} aria-hidden className="shrink-0" />
          {!collapsed && "Sign out"}
        </button>
      </div>
    </div>
  );
}
