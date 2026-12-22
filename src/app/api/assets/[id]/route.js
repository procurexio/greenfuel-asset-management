import { readBody, invalid } from "@/lib/security.mjs";
import pool from "@/lib/db";
import { checkPermission } from "@/lib/auth";

const formatDate = (d) => {
  if (!d) return null;
  const date = new Date(d);
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
};

export async function GET(req, context) {
  const auth = await checkPermission(req, "view_assets");
  if (!auth.ok) return new Response(JSON.stringify({ message: auth.error }), { status: auth.error === "Unauthorized" ? 401 : 403 });

  const params = await context.params; // ✅ FIXED: Await params
  const { id } = params;

  try {
    const [rows] = await pool.query(
      `SELECT id, asset_code, make, model, serial_no, po_no, invoice_no, invoice_date,
              amount, vendor, warranty_years, warranty_start, warranty_end, created_at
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
  if (!auth.ok) return new Response(JSON.stringify({ message: auth.error }), { status: auth.error === "Unauthorized" ? 401 : 403 });


  const params = await context.params; // ✅ FIXED: Await params
  const { id } = params;
  const body = await readBody(req);
  if (!body) return invalid();
  const data = body;

  try {
    const query = `
      UPDATE assets SET
      asset_code = ?, make = ?, model = ?, serial_no = ?, po_no = ?, invoice_no = ?,
      invoice_date = ?, amount = ?, vendor = ?, warranty_years = ?, warranty_start = ?, warranty_end = ?
      WHERE id = ?
    `;

    const values = [
      data.asset_code || null,
      data.make || null,
      data.model || null,
      data.serial_no || null,
      data.po_no || null,
      data.invoice_no || null,
      formatDate(data.invoice_date),
      data.amount ?? null,
      data.vendor || null,
      data.warranty_years ?? null,
      formatDate(data.warranty_start),
      formatDate(data.warranty_end),
      id,
    ];

    const [result] = await pool.query(query, values);
    if (result.affectedRows === 0) return new Response(JSON.stringify({ message: "Asset not found" }), { status: 404 });

    return new Response(JSON.stringify({ message: "Asset updated successfully" }), { status: 200 });
  } catch (err) {
    console.error("assets/[id] operation failed", err?.code || "ERROR");
    return new Response(JSON.stringify({ message: "Failed to update asset" }), { status: 500 });
  }
}

export async function DELETE(req, context) {
  const auth = await checkPermission(req, "manage_assets");
  if (!auth.ok) {
    return new Response(JSON.stringify({ message: auth.error }), { status: auth.error === "Unauthorized" ? 401 : 403 });
  }

  // Enforce admin-only constraint for permanent asset deletion
  if (auth.user.role !== "admin") {
    return new Response(JSON.stringify({ message: "Insufficient permissions. Only Admins can permanently delete assets." }), { status: 403 });
  }

  const params = await context.params;
  const { id } = params;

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
    await conn.query("DELETE FROM software_assignments WHERE asset_id = ?", [id]);
    await conn.query("DELETE FROM transfers WHERE asset_code = ?", [asset_code]);
    await conn.query("DELETE FROM issues WHERE asset_code = ?", [asset_code]);
    await conn.query("DELETE FROM asset_history WHERE asset_code = ?", [asset_code]);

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