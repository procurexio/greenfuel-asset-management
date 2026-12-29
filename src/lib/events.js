// src/lib/events.js
// Names and icons for audit log entries, shared by the dashboard, activity log and asset pages.

import { AppWindow, ArrowRightLeft, Package, Pencil, RotateCcw, Trash2, UserPlus, Settings } from "lucide-react";

const EVENTS = {
  ASSET_REGISTERED: ["Asset registered", Package, "text-stock"],
  ASSET_ISSUED: ["Asset issued", UserPlus, "text-issued"],
  ASSET_TRANSFERRED: ["Asset transferred", ArrowRightLeft, "text-issued"],
  ASSET_RETURNED: ["Asset returned", RotateCcw, "text-stock"],
  ASSET_GARBAGE: ["Marked as garbage", Trash2, "text-garbage"],
  SOFTWARE_REGISTERED: ["Software registered", AppWindow, "text-stock"],
  SOFTWARE_ASSIGNED: ["Software assigned", AppWindow, "text-issued"],
  SOFTWARE_REMOVED: ["Software removed", AppWindow, "text-garbage"],
  SOFTWARE_UPDATED: ["Software updated", Pencil, "text-muted"],
  SOFTWARE_DELETED: ["Software deleted", Trash2, "text-garbage"],
};

export function eventInfo(type) {
  const [label, Icon, color] = EVENTS[type] ?? [String(type ?? "Update").replaceAll("_", " ").toLowerCase(), Settings, "text-muted"];
  return { label, Icon, color };
}
