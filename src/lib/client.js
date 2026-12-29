// src/lib/client.js
// Browser-side helpers shared by every page.

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

/** Fired after every successful save, so all data on screen reloads together. */
export const DATA_CHANGED = "gf:data-changed";

async function send(path, { method = "GET", body, signal, signOutOn401 = true } = {}) {
  let res;
  try {
    res = await fetch(path, {
      method,
      signal,
      credentials: "same-origin",
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch (err) {
    if (err.name === "AbortError") throw err;
    throw new ApiError("Can't reach the server. Check your connection and try again.", 0);
  }
  if (res.ok) return res;

  const data = await res.json().catch(() => null);
  if (res.status === 401 && signOutOn401) window.location.assign("/");
  if (res.status === 403 && data?.message === "Password change required") {
    window.location.assign("/dashboard/change-password");
  }
  throw new ApiError(data?.message || "Something went wrong. Please try again.", res.status);
}

export async function api(path, options) {
  const data = await (await send(path, options)).json();
  if (options?.method && !path.startsWith("/api/auth")) window.dispatchEvent(new Event(DATA_CHANGED));
  return data;
}

export async function downloadReport(type) {
  const res = await send(`/api/reports?type=${encodeURIComponent(type)}`);
  // The API answers with plain text when there is nothing to export.
  if (!res.headers.get("content-type")?.includes("text/csv")) {
    throw new ApiError("There is no data for this report yet.", 200);
  }
  const url = URL.createObjectURL(await res.blob());
  const link = document.createElement("a");
  link.href = url;
  link.download = `${type}-report.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

const DAY = { day: "2-digit", month: "short", year: "numeric" };

function parse(value) {
  // A bare calendar date is local, not midnight UTC.
  const date = new Date(/^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T00:00:00` : value);
  return value && !Number.isNaN(date.getTime()) ? date : null;
}

export const formatDate = (value) => parse(value)?.toLocaleDateString("en-IN", DAY) ?? "—";

export const formatDateTime = (value) =>
  parse(value)?.toLocaleString("en-IN", { ...DAY, hour: "2-digit", minute: "2-digit" }) ?? "—";

export function dateInput(value) {
  const date = parse(value);
  return date
    ? [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-")
    : "";
}

export const formatMoney = (value) =>
  value === null || value === undefined || value === ""
    ? "—"
    : Number(value).toLocaleString("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 });

export const usagePercent = ({ seats_used, seats_total }) =>
  Number(seats_total) > 0 ? Math.round((Number(seats_used) / Number(seats_total)) * 100) : 0;
