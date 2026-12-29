import { readBody, invalid, routeId, blank, dateOnly, dbFailure } from "@/lib/security.mjs";
import pool from "@/lib/db";
import { checkPermission, denied } from "@/lib/auth";
import { logHistory } from "@/lib/history";

export async function GET(req, context) {
  const auth = await checkPermission(req, "view_software");
  if (!auth.ok)
    return denied(auth);

  const id = await routeId(context);
  if (!id) return invalid();

  try {
    const [rows] = await pool.query(
      `SELECT * FROM software WHERE id = ? AND deleted_at IS NULL`,
      [id]
    );

    if (!rows.length)
      return new Response(JSON.stringify({ message: "Software not found" }), { status: 404 });

    if (!(await checkPermission(req, "manage_software")).ok) rows[0].license_key = null;
    return new Response(JSON.stringify(rows[0]), { status: 200 });
  } catch (err) {
    console.error("software/[id] operation failed", err?.code || "ERROR");
    return new Response(JSON.stringify({ message: "Failed to fetch software" }), { status: 500 });
  }
}

export async function PUT(req, context) {
  const auth = await checkPermission(req, "manage_software");
  if (!auth.ok)
    return denied(auth);

  const id = await routeId(context);
  const data = await readBody(req);
  if (!id || !data) return invalid();
  const seats = Number(data.seats_total);
  const dates = [data.purchase_date, data.expiry_date].map(dateOnly);
  if (blank(data.name) || !Number.isSafeInteger(seats) || seats < 1 || dates.includes(undefined)) {
    return Response.json({ message: "Check the name, seats and dates" }, { status: 400 });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [[current]] = await conn.query(
      "SELECT seats_used FROM software WHERE id = ? AND deleted_at IS NULL FOR UPDATE", [id]);
    if (!current) {
      await conn.rollback();
      return Response.json({ message: "Software not found" }, { status: 404 });
    }
    if (seats < current.seats_used) {
      await conn.rollback();
      return Response.json(
        { message: `${current.seats_used} seats are in use. Remove assignments before lowering the total.` },
        { status: 409 });
    }

    await conn.query(
      `UPDATE software SET
       name = ?, version = ?, vendor = ?, license_type = ?,
       license_key = ?, purchase_date = ?, expiry_date = ?,
       seats_total = ?, notes = ?
       WHERE id = ?`,
      [
        data.name, data.version || null, data.vendor || null, data.license_type || "PERPETUAL",
        data.license_key || null, dates[0], dates[1], seats, data.notes || null, id,
      ]
    );

    await logHistory({
      eventType: "SOFTWARE_UPDATED",
      description: `Software updated: ${data.name}`,
      performedBy: auth.user.email,
    }, conn);

    await conn.commit();
    return Response.json({ message: "Software updated" });
  } catch (err) {
    await conn.rollback();
    console.error("software/[id] operation failed", err?.code || "ERROR");
    return dbFailure(err, "Update failed", "This license key already exists");
  } finally {
    conn.release();
  }
}

export async function DELETE(req, context) {

  const auth = await checkPermission(req, "manage_software");

  if (!auth.ok)
    return denied(auth);


  const id = await routeId(context);
  if (!id) return invalid();

  const conn = await pool.getConnection();

  try {

    await conn.beginTransaction();

    const [[software]] = await conn.query(
      `SELECT name FROM software WHERE id = ? AND deleted_at IS NULL`,
      [id]
    );

    if (!software) {
      await conn.rollback();
      return new Response(
        JSON.stringify({ message: "Software not found" }),
        { status: 404 }
      );
    }

    await conn.query(
      `UPDATE software SET deleted_at = NOW() WHERE id = ?`,
      [id]
    );

    await logHistory({
      eventType: "SOFTWARE_DELETED",
      description: `Software deleted: ${software.name}`,
      performedBy: auth.user.email,
    }, conn);

    await conn.commit();

    return new Response(
      JSON.stringify({ message: "Software deleted successfully" }),
      { status: 200 }
    );

  } catch (err) {

    await conn.rollback();

    console.error("software/[id] operation failed", err?.code || "ERROR");

    return new Response(
      JSON.stringify({ message: "Delete failed" }),
      { status: 500 }
    );

  } finally {

    conn.release();

  }

}