// src/components/ui.jsx
// The shared interface pieces. Pages compose these instead of styling their own.
"use client";

import Link from "next/link";
import { useId, useState } from "react";
import {
  ChevronLeft, ChevronRight, CircleAlert, CircleCheck, Eye, EyeOff, Inbox, LoaderCircle, Search, TriangleAlert,
} from "lucide-react";

const cx = (...parts) => parts.filter(Boolean).join(" ");

/* ---------- Buttons ---------- */

const VARIANTS = {
  primary: "bg-brand text-on-brand hover:bg-brand-hover",
  secondary: "border border-line-strong bg-surface text-ink hover:bg-sunken",
  ghost: "text-muted hover:bg-sunken hover:text-ink",
  danger: "bg-danger text-white hover:bg-danger-hover dark:text-canvas",
  dangerGhost: "text-danger hover:bg-danger-soft",
};
const SIZES = { md: "h-10 px-4 text-sm", sm: "h-8 px-2 text-[13px]" };

export function Button({ variant = "secondary", size = "md", icon: Icon, busy = false, disabled, href, className, children, ...props }) {
  const classes = cx(
    "inline-flex items-center justify-center gap-1.5 rounded-lg font-medium whitespace-nowrap transition-colors",
    "disabled:cursor-not-allowed disabled:opacity-50", VARIANTS[variant], SIZES[size], className
  );
  const glyph = size === "sm" ? 14 : 16;
  const content = (
    <>
      {busy ? <LoaderCircle size={glyph} className="animate-spin" /> : Icon && <Icon size={glyph} aria-hidden />}
      {children}
    </>
  );
  if (href) return <Link href={href} className={classes} {...props}>{content}</Link>;
  return <button type="button" className={classes} disabled={disabled || busy} {...props}>{content}</button>;
}

/* ---------- Page structure ---------- */

export function PageHeader({ title, description, back, children }) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {back && (
          <Link href={back.href} className="mb-2 inline-flex items-center gap-1 rounded text-sm text-muted hover:text-ink">
            <ChevronLeft size={16} aria-hidden /> {back.label}
          </Link>
        )}
        <h1 className="flex flex-wrap items-center gap-3 text-2xl font-semibold tracking-tight">{title}</h1>
        {description && <p className="mt-1 text-sm text-muted">{description}</p>}
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  );
}

export function Card({ title, description, action, flush = false, className, children }) {
  return (
    <section className={cx("rounded-xl border border-line bg-surface", className)}>
      {title && (
        <div className="flex items-center justify-between gap-4 border-b border-line px-5 py-3.5">
          <div>
            <h2 className="text-[15px] font-semibold">{title}</h2>
            {description && <p className="mt-0.5 text-sm text-muted">{description}</p>}
          </div>
          {action}
        </div>
      )}
      <div className={flush ? undefined : "p-5"}>{children}</div>
    </section>
  );
}

export const FormGrid = ({ children }) => (
  <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2 xl:grid-cols-3">{children}</div>
);

/** The same form layout on a page and in a popup: sections, then actions that stay in view. */
export function FormShell({ onSubmit, error, onCancel, submitLabel, busyLabel = "Saving…", busy, disabled, icon, children }) {
  return (
    <form onSubmit={(e) => { e.preventDefault(); if (!busy) onSubmit(); }}>
      <div className="divide-y divide-line">{children}</div>
      <div className="sticky bottom-0 z-10 space-y-3 rounded-b-xl border-t border-line bg-surface px-6 py-4">
        {error && <Alert>{error}</Alert>}
        <div className="flex justify-end gap-2">
          {onCancel && <Button onClick={onCancel} disabled={busy}>Cancel</Button>}
          <Button type="submit" variant="primary" icon={icon} busy={busy} disabled={disabled}>
            {busy ? busyLabel : submitLabel}
          </Button>
        </div>
      </div>
    </form>
  );
}

export function FormSection({ title, description, plain = false, children }) {
  return (
    <fieldset className="min-w-0 px-6 py-5">
      {title && <legend className="float-left mb-4 w-full font-semibold">{title}
        {description && <span className="mt-0.5 block text-sm font-normal text-muted">{description}</span>}
      </legend>}
      <div className="clear-both">{plain ? children : <FormGrid>{children}</FormGrid>}</div>
    </fieldset>
  );
}

/* ---------- Labels ---------- */

/** Asset codes look like the sticker on the asset itself. */
export function AssetTag({ children }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-[5px] border border-line-strong bg-surface py-0.5 pr-2 pl-1.5 font-mono text-[13px] font-medium whitespace-nowrap text-ink">
      <span aria-hidden className="size-1.5 rounded-full border border-line-strong bg-canvas" />
      {children}
    </span>
  );
}

const DOTS = {
  stock: "bg-stock", issued: "bg-issued", garbage: "bg-garbage",
  brand: "bg-brand", warn: "bg-warn", danger: "bg-danger", neutral: "bg-line-strong",
};

export function Badge({ tone = "neutral", children }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-sunken px-2.5 py-1 text-xs font-medium whitespace-nowrap">
      <span aria-hidden className={cx("size-2 rounded-full", DOTS[tone])} />
      {children}
    </span>
  );
}

const ASSET_STATUS = { IN_STOCK: ["stock", "In stock"], ISSUED: ["issued", "Issued"], GARBAGE: ["garbage", "Garbage"] };

export function StatusBadge({ status }) {
  const [tone, label] = ASSET_STATUS[status] ?? ["neutral", status || "Unknown"];
  return <Badge tone={tone}>{label}</Badge>;
}

/* ---------- Form fields ---------- */

function FieldShell({ id, label, required, hint, className, children }) {
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium">
        {label}
        {required && <span className="text-danger" aria-hidden> *</span>}
      </label>
      {children}
      {hint && <p id={`${id}-hint`} className="mt-1.5 text-xs text-muted">{hint}</p>}
    </div>
  );
}

export function Field({ label, hint, className, as: Tag = "input", value, children, ...props }) {
  const id = useId();
  return (
    <FieldShell id={id} label={label} required={props.required} hint={hint} className={className}>
      <Tag id={id} className="control" value={value ?? ""} aria-describedby={hint ? `${id}-hint` : undefined} {...props}>
        {children}
      </Tag>
    </FieldShell>
  );
}

export function PasswordField({ label, hint, value, ...props }) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  const Icon = visible ? EyeOff : Eye;
  return (
    <FieldShell id={id} label={label} required={props.required} hint={hint}>
      <div className="relative">
        <input id={id} type={visible ? "text" : "password"} className="control pr-11" value={value ?? ""}
          aria-describedby={hint ? `${id}-hint` : undefined} {...props} />
        <button type="button" onClick={() => setVisible(!visible)} aria-label={visible ? "Hide password" : "Show password"}
          className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-lg text-muted hover:text-ink">
          <Icon size={18} />
        </button>
      </div>
    </FieldShell>
  );
}

/** A read-only value. Reads better than a disabled input. */
export function Detail({ label, children, mono = false }) {
  const empty = children === null || children === undefined || children === "";
  return (
    <div className="min-w-0">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className={cx("mt-0.5 text-[15px] break-words", mono && "font-mono text-sm", empty && "text-muted")}>
        {empty ? "—" : children}
      </dd>
    </div>
  );
}

export const DetailGrid = ({ children }) => (
  <dl className="grid gap-x-6 gap-y-5 sm:grid-cols-2 xl:grid-cols-4">{children}</dl>
);

export function SearchInput({ value, onChange, label }) {
  return (
    <div className="relative w-full sm:w-72">
      <Search size={16} aria-hidden className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted" />
      <input type="search" maxLength={200} aria-label={label} placeholder={label} value={value}
        onChange={(e) => onChange(e.target.value)} className="control pl-9" />
    </div>
  );
}

/* ---------- Feedback ---------- */

const ALERTS = {
  error: [CircleAlert, "bg-danger-soft text-danger"],
  warning: [TriangleAlert, "bg-warn-soft text-warn"],
  success: [CircleCheck, "bg-brand-soft text-brand"],
};

export function Alert({ tone = "error", children }) {
  const [Icon, classes] = ALERTS[tone];
  return (
    <div role={tone === "error" ? "alert" : "status"} className={cx("flex items-start gap-2.5 rounded-lg px-3.5 py-3 text-sm", classes)}>
      <Icon size={18} aria-hidden className="mt-px shrink-0" />
      <div className="min-w-0 break-words">{children}</div>
    </div>
  );
}

export function EmptyState({ icon: Icon = Inbox, title, children }) {
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center">
      <Icon size={28} aria-hidden className="text-muted" />
      <p className="mt-3 font-medium">{title}</p>
      {children && <div className="mt-1 max-w-sm text-sm text-muted">{children}</div>}
    </div>
  );
}

export function ErrorState({ error, onRetry }) {
  return (
    <EmptyState icon={TriangleAlert} title={error.status === 404 ? "Not found" : "This didn't load"}>
      <p>{error.message}</p>
      {onRetry && error.status !== 404 && <Button className="mt-4" size="sm" onClick={onRetry}>Try again</Button>}
    </EmptyState>
  );
}

export function Loading({ label = "Loading" }) {
  return (
    <div role="status" className="flex items-center justify-center gap-2.5 py-20 text-sm text-muted">
      <LoaderCircle size={18} aria-hidden className="animate-spin" /> {label}…
    </div>
  );
}

/* ---------- Lists ---------- */

/** columns: [{ label, render(row), align? }] */
export function DataTable({ list, columns, empty, emptyHint, rowKey = (row) => row.id }) {
  if (list.loading) return <Loading />;
  if (list.error) return <ErrorState error={list.error} onRetry={list.reload} />;
  if (!list.rows.length) {
    return list.searching
      ? <EmptyState icon={Search} title="No matches">Try a different search.</EmptyState>
      : <EmptyState title={empty}>{emptyHint}</EmptyState>;
  }
  return (
    <div className={cx("overflow-x-auto transition-opacity", list.refreshing && "opacity-60")} aria-busy={list.refreshing}>
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-line">
            {columns.map(({ label }) => (
              <th key={label} scope="col" className={cx("px-3 py-3 font-medium whitespace-nowrap text-muted first:pl-5 last:pr-5", label === "Actions" && "text-right")}>{label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {list.rows.map((row) => (
            <tr key={rowKey(row)} className="border-b border-line last:border-0 hover:bg-sunken/60">
              {columns.map(({ label, render, className }) => (
                <td key={label} className={cx("px-3 py-2.5 first:pl-5 last:pr-5", className)}>{render(row)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Pagination({ list, sizes = [5, 10, 25, 50] }) {
  if (list.loading || list.error || !list.total) return null;
  const { page, pages, size, total } = list;
  const start = (page - 1) * size + 1;
  return (
    <nav aria-label="Pages" className="flex flex-col items-center justify-between gap-3 border-t border-line px-5 py-3 text-sm sm:flex-row">
      <label className="flex items-center gap-2 text-muted">
        Rows
        <select value={size} onChange={(e) => list.setSize(Number(e.target.value))} className="rounded-md border border-line-strong bg-surface px-2 py-1 text-ink">
          {sizes.map((n) => <option key={n}>{n}</option>)}
        </select>
        <span className="tabular-nums">{start}–{Math.min(start + size - 1, total)} of {total}</span>
      </label>
      <div className="flex items-center gap-2">
        <Button size="sm" icon={ChevronLeft} disabled={page <= 1} onClick={() => list.setPage(page - 1)}>Previous</Button>
        <span className="px-1 text-muted tabular-nums">Page {page} of {pages}</span>
        <Button size="sm" disabled={page >= pages} onClick={() => list.setPage(page + 1)}>Next <ChevronRight size={14} aria-hidden /></Button>
      </div>
    </nav>
  );
}

export function Meter({ percent, label }) {
  const tone = percent >= 90 ? "bg-danger" : percent >= 70 ? "bg-garbage" : "bg-brand";
  return (
    <div role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(percent, 100)}
      className="h-2 overflow-hidden rounded-full bg-sunken">
      <div className={cx("h-full rounded-full", tone)} style={{ width: `${Math.min(percent, 100)}%` }} />
    </div>
  );
}

export function Stat({ label, value, tone }) {
  return (
    <div className="bg-surface px-5 py-4">
      <p className="flex items-center gap-2 text-sm text-muted">
        {tone && <span aria-hidden className={cx("size-2 rounded-full", DOTS[tone])} />}
        {label}
      </p>
      <p className="mt-1 text-3xl font-semibold tracking-tight">{Number(value ?? 0).toLocaleString("en-IN")}</p>
    </div>
  );
}

export const StatRow = ({ children }) => (
  <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line lg:grid-cols-4">{children}</div>
);
