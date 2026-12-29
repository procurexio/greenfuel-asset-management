import { readBody, invalid } from "@/lib/security.mjs";
import pool from "@/lib/db";
import { checkPermission, denied } from "@/lib/auth";
import { logHistory } from "@/lib/history";


export async function POST(req) {

  const auth = await checkPermission(req, "manage_software");

  if (!auth.ok)
    return denied(auth);


  const body = await readBody(req);
  if (!body) return invalid();
  const { software_id, asset_id } = body;
  if (!software_id || !asset_id) return invalid();

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    /* Check seat availability */
    const [[software]] = await conn.query(
      `
      SELECT name, seats_total, seats_used
      FROM software
      WHERE id = ? AND deleted_at IS NULL FOR UPDATE
      `,
      [software_id]
    );

    /* Prevent duplicate assignment */
    const [[existing]] = await conn.query(
      `
      SELECT id FROM software_assignments
      WHERE software_id = ?
      AND asset_id = ?
      AND removed_at IS NULL
      `,
      [software_id, asset_id]
    );

    if (existing) {

      await conn.rollback();

      return new Response(JSON.stringify({
        message: "Software already assigned"
      }), { status: 409 });

    }

    if (!software || software.seats_used >= software.seats_total) {

      await conn.rollback();

      return new Response(JSON.stringify({
        message: "No seats available"
      }), { status: 409 });

    }

    const [[asset]] = await conn.query("SELECT asset_code FROM assets WHERE id = ?", [asset_id]);
    if (!asset) {
      await conn.rollback();
      return Response.json({ message: "Asset not found" }, { status: 404 });
    }

    /* Assign */
    const [result] = await conn.query(
      `
      INSERT INTO software_assignments
      (software_id, asset_id, assigned_by)
      VALUES (?, ?, ?)
      `,
      [software_id, asset_id, auth.user.email]
    );

    await conn.query(
      `
      UPDATE software
      SET seats_used = seats_used + 1
      WHERE id = ?
      `,
      [software_id]
    );

    await logHistory({

      eventType: "SOFTWARE_ASSIGNED",

      assetId: asset_id,

      assetCode: asset.asset_code,

      description: `${software.name} assigned`,

      performedBy: auth.user.email,

    }, conn);

    await conn.commit();

    return new Response(JSON.stringify({
      message: "Software assigned",
      assignment_id: result.insertId
    }), { status: 201 });

  }
  catch (err) {

    await conn.rollback();

    console.error("software/assign operation failed", err?.code || "ERROR");

    return new Response(JSON.stringify({
      message: "Assignment failed"
    }), { status: 500 });

  }
  finally {

    conn.release();

  }

}