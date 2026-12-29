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
        a.id AS asset_id,
        a.asset_code,
        a.make,
        a.model,
        a.serial_no,
        a.status,
        sa.assigned_at,
        sa.assigned_by
      FROM software_assignments sa
      JOIN assets a ON a.id = sa.asset_id
      WHERE sa.software_id = ?
      AND sa.removed_at IS NULL
      ORDER BY sa.assigned_at DESC
      `,
      [id]
    );

    return new Response(JSON.stringify(rows), { status: 200 });

  } catch (err) {

    console.error("software/[id]/assets operation failed", err?.code || "ERROR");

    return new Response(JSON.stringify({
      message: "Failed to fetch assets"
    }), { status: 500 });

  }

}