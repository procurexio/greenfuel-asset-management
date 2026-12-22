import pool from "@/lib/db";
import { checkPermission } from "@/lib/auth";
import { logHistory } from "@/lib/history";

export async function DELETE(req, context) {

  const auth = await checkPermission(req, "manage_software");

  if (!auth.ok)
    return new Response(JSON.stringify({ message: auth.error }), { status: auth.error === "Unauthorized" ? 401 : 403 });


  const { id } = await context.params;

  const conn = await pool.getConnection();

  try {

    await conn.beginTransaction();

    const [[assignment]] = await conn.query(
      `
      SELECT software_id, asset_id
      FROM software_assignments
      WHERE id = ? AND removed_at IS NULL FOR UPDATE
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

      description: `Software ID ${assignment.software_id} removed`,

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