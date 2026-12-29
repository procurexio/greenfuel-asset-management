// src/lib/access.js
// The one place that says which permissions a page needs. The page gate, sidebar and
// buttons all read it. The API checks the same permissions again on every request.

const RULES = [
  [/^\/dashboard$/, ["view_dashboard"]],
  [/^\/dashboard\/assets$/, ["view_assets"]],
  [/^\/dashboard\/assets\/new$/, ["manage_assets"]],
  [/^\/dashboard\/assets\/return$/, ["manage_issues"]],
  [/^\/dashboard\/assets\/[^/]+$/, ["view_assets"], ["manage_assets"]],
  [/^\/dashboard\/garbage$/, ["manage_assets", "view_assets"]],
  [/^\/dashboard\/issues$/, ["view_issues"]],
  [/^\/dashboard\/issues\/new$/, ["manage_issues", "view_assets"]],
  [/^\/dashboard\/issues\/[^/]+$/, ["view_issues"], ["manage_issues"]],
  [/^\/dashboard\/transfer\/new$/, ["manage_transfers", "view_issues"]],
  [/^\/dashboard\/transfer\/history$/, ["view_transfers"]],
  [/^\/dashboard\/software$/, ["view_software"]],
  [/^\/dashboard\/software\/new$/, ["manage_software"]],
  [/^\/dashboard\/software\/[^/]+$/, ["view_software"], ["manage_software"]],
  [/^\/dashboard\/software\/[^/]+\/assets$/, ["view_software"]],
  [/^\/dashboard\/reports$/, ["view_reports"]],
  [/^\/dashboard\/history$/, ["view_history"]],
  [/^\/dashboard\/users$/, ["manage_users"]],
  [/^\/dashboard\/change-password$/, []],
];

export function canOpen(can, pathname, editing = false) {
  const path = pathname.replace(/\/+$/, "") || "/";
  const rule = RULES.find(([pattern]) => pattern.test(path));
  // A page nobody listed stays closed until someone decides who may see it.
  if (!rule) return false;
  const [, view, edit = []] = rule;
  return [...view, ...(editing ? edit : [])].every(can);
}
