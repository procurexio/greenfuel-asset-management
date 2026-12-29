import { readBody, invalid, routeId, blank, dateOnly, amountOf, dbFailure } from "@/lib/security.mjs";
import pool from "@/lib/db";
import { checkPermission, denied } from "@/lib/auth";

export async function GET(req, context) {
  const auth = await checkPermission(req, "view_assets");
  if (!auth.ok) return denied(auth);

  const id = await routeId(context);
  if (!id) return invalid();

  try {
    const [rows] = await pool.query(
      `SELECT id, asset_code, make, model, serial_no, po_no, invoice_no, invoice_date,
              amount, vendor, warranty_years, warranty_start, warranty_end, status, created_at
       FROM assets
       WHERE id = ?`,
      [id]
    );

    if (!rows.length) return new Response(JSON.stringify({ message: "Asset not found" }), { status: 404 });
    return new Response(JSON.stringify(rows[0]), { status: 200 });
  } catch (err) {
    console.error("assets/[id] operation failed", err?.code || "ERROR");
    return new Response(JSON.stringify({ message: "Failed to fetch asset" }), { status: 500 });
  }
}

export async function PUT(req, context) {
  const auth = await checkPermission(req, "manage_assets");
  if (!auth.ok) return denied(auth);


  const id = await routeId(context);
  const data = await readBody(req);
  if (!id || !data) return invalid();
  if (blank(data.asset_code) || blank(data.serial_no)) {
    return Response.json({ message: "Asset code and serial number are required" }, { status: 400 });
  }
  const dates = [data.invoice_date, data.warranty_start, data.warranty_end].map(dateOnly);
  const numbers = [data.amount, data.warranty_years].map(amountOf);
  if ([...dates, ...numbers].includes(undefined)) {
    return Response.json({ message: "Check the dates and numbers" }, { status: 400 });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [[current]] = await conn.query("SELECT asset_code FROM assets WHERE id = ? FOR UPDATE", [id]);
    if (!current) {
      await conn.rollback();
      return Response.json({ message: "Asset not found" }, { status: 404 });
    }

    await conn.query(
      `UPDATE assets SET
       asset_code = ?, make = ?, model = ?, serial_no = ?, po_no = ?, invoice_no = ?,
       invoice_date = ?, amount = ?, vendor = ?, warranty_years = ?, warranty_start = ?, warranty_end = ?
       WHERE id = ?`,
      [
        data.asset_code, data.make || null, data.model || null, data.serial_no,
        data.po_no || null, data.invoice_no || null, dates[0], numbers[0],
        data.vendor || null, numbers[1], dates[1], dates[2], id,
      ]
    );

    // Related records point at the asset by its code, so a renamed asset must take them along.
    if (String(data.asset_code) !== String(current.asset_code)) {
      for (const table of ["issues", "transfers", "garbage", "asset_history"]) {
        await conn.query(`UPDATE ${table} SET asset_code = ? WHERE asset_code = ?`,
          [data.asset_code, current.asset_code]);
      }
    }

    await conn.commit();
    return Response.json({ message: "Asset updated successfully" });
  } catch (err) {
    await conn.rollback();
    console.error("assets/[id] operation failed", err?.code || "ERROR");
    return dbFailure(err, "Failed to update asset", "That asset code or serial number is already registered");
  } finally {
    conn.release();
  }
}

export async function DELETE(req, context) {
  const auth = await checkPermission(req, "manage_assets");
  if (!auth.ok) {
    return denied(auth);
  }

  // Enforce admin-only constraint for permanent asset deletion
  if (auth.user.role !== "admin") {
    return new Response(JSON.stringify({ message: "Insufficient permissions. Only Admins can permanently delete assets." }), { status: 403 });
  }

  const id = await routeId(context);
  if (!id) return invalid();

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [rows] = await conn.query("SELECT asset_code, status FROM assets WHERE id = ? FOR UPDATE", [id]);
    if (!rows.length) {
      await conn.rollback();
      return new Response(JSON.stringify({ message: "Asset not found" }), { status: 404 });
    }

    const { asset_code, status } = rows[0];
    if (status !== "GARBAGE") {
      await conn.rollback();
      return new Response(JSON.stringify({ message: "Only garbage assets can be permanently deleted" }), { status: 400 });
    }

    // Safely cascading-delete any related metadata rows
    // Give back the licence seats this asset still holds before its assignments disappear.
    await conn.query(
      `UPDATE software SET seats_used = GREATEST(seats_used - 1, 0)
       WHERE id IN (SELECT software_id FROM software_assignments WHERE asset_id = ? AND removed_at IS NULL)`, [id]);
    await conn.query("DELETE FROM software_assignments WHERE asset_id = ?", [id]);
    await conn.query("DELETE FROM transfers WHERE asset_code = ?", [asset_code]);
    await conn.query("DELETE FROM issues WHERE asset_code = ?", [asset_code]);
    await conn.query("DELETE FROM asset_history WHERE asset_code = ? OR asset_id = ?", [asset_code, id]);

    // Finally delete the asset itself
    await conn.query("DELETE FROM assets WHERE id = ?", [id]);

    await conn.commit();
    console.info("asset.deleted", { actorId: auth.user.id, assetId: rows[0].asset_code });
    return new Response(JSON.stringify({ message: "Asset permanently deleted successfully" }), { status: 200 });
  } catch (err) {
    await conn.rollback();
    console.error("Permanent deletion error:", err?.code || "ERROR");
    return new Response(JSON.stringify({ message: "Failed to delete asset permanently" }), { status: 500 });
  } finally {
    conn.release();
  }
}