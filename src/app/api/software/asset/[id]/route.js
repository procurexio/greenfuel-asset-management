import { invalid, routeId } from "@/lib/security.mjs";
import pool from "@/lib/db";
import { checkPermission, denied } from "@/lib/auth";

export async function GET(req, context) {
  const auth = await checkPermission(req, "view_software");
  if (!auth.ok)
    return denied(auth);


  const id = await routeId(context);
  if (!id) return invalid();

  try {
    const [rows] = await pool.query(
      `
      SELECT
        sa.id AS assignment_id,
        s.id AS software_id,
        s.name,
        s.version,
        s.vendor,
        s.license_type,
        sa.assigned_at
      FROM software_assignments sa
      JOIN software s ON sa.software_id = s.id
      WHERE sa.asset_id = ?
      AND sa.removed_at IS NULL
      `,
      [id]
    );

    return new Response(JSON.stringify(rows), { status: 200 });
  } catch (err) {
    console.error("software/asset/[id] operation failed", err?.code || "ERROR");
    return new Response(JSON.stringify({ message: "Failed to fetch assigned software" }), { status: 500 });
  }
}