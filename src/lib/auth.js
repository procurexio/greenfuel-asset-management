import jwt from "jsonwebtoken";
import { createHmac } from "node:crypto";
import pool from "@/lib/db";

export const cookieOptions = {
  name: "token", httpOnly: true, secure: process.env.NODE_ENV === "production",
  sameSite: "lax", path: "/", maxAge: 86400,
};

// Never include the password hash itself in a token. Rehashing revokes old sessions.
function binding(user) {
  return createHmac("sha256", process.env.JWT_SECRET)
    .update(JSON.stringify(["session-v1", user.id, user.email, user.role, user.passwordHash]))
    .digest("base64url");
}

export function signSession(user) {
  return jwt.sign({ id: user.id, binding: binding(user) }, process.env.JWT_SECRET,
    { algorithm: "HS256", expiresIn: "1d" });
}

const unauthorized = { ok: false, error: "Unauthorized" };
const unavailable = { ok: false, error: "Service temporarily unavailable" };

export function denied(auth) {
  const status = auth.error === unauthorized.error ? 401 : auth.error === unavailable.error ? 503 : 403;
  return Response.json({ message: auth.error }, { status });
}

export async function verifyAuth(req, { allowPending = false, permission = null } = {}) {
  let claims;
  try {
    const token = req.cookies.get("token")?.value;
    if (!token) return unauthorized;
    claims = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ["HS256"] });
    if (!claims.binding || !claims.exp || !Number.isSafeInteger(claims.id)) return unauthorized;
  } catch {
    return unauthorized;
  }

  try {
    const [[record]] = await pool.execute(
      `SELECT u.id, u.email, u.passwordHash, u.must_change_password, r.name AS role,
        EXISTS (SELECT 1 FROM role_permissions rp JOIN permissions p ON p.id = rp.permission_id
                WHERE rp.role_id = u.role_id AND p.name = ?) AS allowed
       FROM users u JOIN roles r ON u.role_id = r.id
       WHERE u.id = ? AND u.status = 'active'`, [permission, claims.id]);
    if (!record || claims.binding !== binding(record)) return unauthorized;
    if (record.must_change_password && !allowPending)
      return { ok: false, error: "Password change required" };
    if (permission && !record.allowed)
      return { ok: false, error: "Insufficient permissions" };
    const { id, email, role, must_change_password } = record;
    return { ok: true, user: { id, email, role, must_change_password: Boolean(must_change_password) } };
  } catch (err) {
    // A database outage must not look like an expired session.
    console.error("Session lookup failed", err?.code || "ERROR");
    return unavailable;
  }
}

export function checkPermission(req, permission) {
  if (typeof permission !== "string" || !permission.trim()) return unauthorized;
  return verifyAuth(req, { permission });
}

// A delegated user manager may maintain ordinary users, never administrators.
export async function canManageAccount(actor, id, role, status) {
  if (id === actor.id && ((role && role !== actor.role) || status === "inactive")) return false;
  if (actor.role === "admin") return true;
  if (role && !["employee", "manager"].includes(role)) return false;
  if (!id) return true;
  const [[target]] = await pool.execute(
    "SELECT r.name AS role FROM users u JOIN roles r ON u.role_id = r.id WHERE u.id = ?", [id]);
  return target && target.role !== "admin";
}
