// src/app/api/auth/me/route.js

import pool from "@/lib/db";
import { verifyAuth, denied } from "@/lib/auth";

/**
 * GET /api/auth/me
 * Returns the signed-in user and the permissions their role grants,
 * so the interface shows exactly what the API will allow.
 */
export async function GET(req) {
  const auth = await verifyAuth(req, { allowPending: true });
  if (!auth.ok) return denied(auth);

  try {
    const { id, email, role, must_change_password } = auth.user;
    const [[profile]] = await pool.query("SELECT first_name, last_name FROM users WHERE id = ?", [id]);
    const [granted] = await pool.query(
      `SELECT p.name FROM permissions p
       JOIN role_permissions rp ON rp.permission_id = p.id
       JOIN users u ON u.role_id = rp.role_id
       WHERE u.id = ?`, [id]);

    return Response.json({
      id, email, role, must_change_password,
      first_name: profile?.first_name ?? null,
      last_name: profile?.last_name ?? null,
      permissions: granted.map(row => row.name),
    });
  } catch (err) {
    console.error("GET /api/auth/me error:", err?.code || "ERROR");
    return Response.json({ message: "Server error" }, { status: 500 });
  }
}
