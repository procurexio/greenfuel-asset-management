import { isIP } from "node:net";

const invalid = () => Response.json({ message: "Invalid request" }, { status: 400 });
const ids = new Set(["userId", "software_id", "asset_id"]);

export async function readBody(req) {
  try {
    if (!req.body || Number(req.headers.get("content-length")) > 131072) return null;
    const chunks = [];
    let size = 0;
    for await (const chunk of req.body) {
      size += chunk.byteLength;
      if (size > 131072) return null;
      chunks.push(chunk);
    }
    const body = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    if (!body || typeof body !== "object" || Array.isArray(body)) return null;
    for (const [key, value] of Object.entries(body)) {
      if (value !== null && typeof value === "object") return null;
      if (typeof value === "number" && !Number.isFinite(value)) return null;
      if (ids.has(key)) {
        if (!/^\d+$/.test(value) || !Number.isSafeInteger(+value) || +value < 1) return null;
        body[key] = +value;
      }
      if (key === "permanent" && typeof value !== "boolean") return null;
      if (["role_name", "permission", "password", "currentPassword", "newPassword"].includes(key)
          && (typeof value !== "string" || !value.trim() || value.length > 1024)) return null;
    }
    return body;
  } catch {
    return null;
  }
}

export function validPage(params) {
  const page = params.get("page") ?? "1";
  const limit = params.get("limit") ?? "10";
  return /^[1-9]\d*$/.test(page) && /^[1-9]\d*$/.test(limit) &&
    +limit <= 200 && Number.isSafeInteger(+page * +limit) &&
    (params.get("search") || "").length <= 512;
}

export function csvCell(value) {
  let text = String(value ?? "-");
  if (typeof value === "string" && text !== "-" && /^[\s\uFEFF]*[=+@-]/u.test(text)
      && !/^-\d+(\.\d+)?$/.test(text)) text = "'" + text;
  return text.replaceAll('"', '""');
}

// Bounded process-local fixed windows. Only trust a proxy-overwritten IP header by opt-in.
const windows = new Map();
export function limited(key, max, now = Date.now()) {
  let bucket = windows.get(key);
  if (!bucket || now >= bucket.until) {
    if (windows.size >= 10000) {
      // Evict the oldest bucket rather than denying all new accounts.
      windows.delete(windows.keys().next().value);
    }
    bucket = { count: 0, until: now + 60000 };
    windows.delete(key);
    windows.set(key, bucket);
  }
  return ++bucket.count > max;
}

export function throttle(req, action, account, max) {
  const ip = req.headers.get("x-real-ip");
  if ((process.env.TRUST_NGINX_IP === "true" && isIP(ip || "") &&
       limited("ip:" + action + ":" + ip, max * 5)) ||
      limited(action + ":" + account, max)) {
    return Response.json({ message: "Too many requests. Please retry in a minute." },
      { status: 429, headers: { "Retry-After": "60" } });
  }
  return null;
}
export { invalid };
