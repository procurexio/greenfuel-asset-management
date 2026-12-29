import { invalid, routeId } from "@/lib/security.mjs";
import pool from "@/lib/db";
import { checkPermission, denied } from "@/lib/auth";
import { logHistory } from "@/lib/history";

export async function DELETE(req, context) {

  const auth = await checkPermission(req, "manage_software");

  if (!auth.ok)
    return denied(auth);


  const id = await routeId(context);
  if (!id) return invalid();

  const conn = await pool.getConnection();

  try {

    await conn.beginTransaction();

    const [[assignment]] = await conn.query(
      `
      SELECT sa.software_id, sa.asset_id, s.name, a.asset_code
      FROM software_assignments sa
      JOIN software s ON s.id = sa.software_id
      LEFT JOIN assets a ON a.id = sa.asset_id
      WHERE sa.id = ? AND sa.removed_at IS NULL FOR UPDATE
      `,
      [id]
    );

    if (!assignment) {
      await conn.rollback();
      return Response.json({ message: "Assignment not found" }, { status: 404 });
    }

    await conn.query(
      `
      UPDATE software_assignments
      SET removed_at = NOW()
      WHERE id = ?
      `,
      [id]
    );

    await conn.query(
      `
      UPDATE software
      SET seats_used = GREATEST(seats_used - 1, 0)
      WHERE id = ?
      `,
      [assignment.software_id]
    );

    await logHistory({

      eventType: "SOFTWARE_REMOVED",

      assetId: assignment.asset_id,

      assetCode: assignment.asset_code,

      description: `${assignment.name} removed`,

      performedBy: auth.user.email,

    }, conn);

    await conn.commit();

    return new Response(JSON.stringify({ message: "Software removed" }), { status: 200 });

  } catch (err) {

    await conn.rollback();

    console.error("software/assign/[id] operation failed", err?.code || "ERROR");

    return new Response(JSON.stringify({ message: "Removal failed" }), { status: 500 });

  } finally {

    conn.release();

  }
}