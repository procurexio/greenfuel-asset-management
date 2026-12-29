import { invalid, routeId } from "@/lib/security.mjs";
import pool from "@/lib/db";
import { checkPermission, denied } from "@/lib/auth";

export async function GET(req, context) {
  const auth = await checkPermission(req, "view_assets");
  if (!auth.ok) {
    return denied(auth);
  }


  const id = await routeId(context);
  if (!id) return invalid();

  try {
    const [[asset]] = await pool.query(
      `SELECT id, asset_code, make, model, serial_no, status
       FROM assets
       WHERE id = ?`,
      [id]
    );

    if (!asset) {
      return new Response(
        JSON.stringify({ message: "Asset not found" }),
        { status: 404 }
      );
    }

    // The audit log is the record of what happened. Issue rows are deleted on return and
    // overwritten on transfer, so they only fill in for events that predate the log.
    const [events] = await pool.query(
      `SELECT event_type, description, performed_by, created_at
       FROM asset_history
       WHERE asset_code = ? OR (asset_code IS NULL AND asset_id = ?)`,
      [asset.asset_code, id]
    );
    const timeline = events.map((h) => ({
      event_type: h.event_type,
      description: h.description,
      performed_by: h.performed_by || "System",
      event_date: h.created_at,
    }));
    const logged = (type) => events.filter((h) => h.event_type === type).length;

    const [issues] = await pool.query(
      "SELECT employee_name, emp_code, created_at FROM issues WHERE asset_code = ?", [asset.asset_code]);
    if (!logged("ASSET_ISSUED")) {
      issues.forEach((i) => timeline.push({
        event_type: "ASSET_ISSUED",
        description: `Issued to ${i.employee_name} (${i.emp_code})`,
        performed_by: "IT Admin",
        event_date: i.created_at,
      }));
    }

    const [transfers] = await pool.query(
      `SELECT from_emp_code, to_emp_code, transfer_date, created_at
       FROM transfers WHERE asset_code = ? ORDER BY id`, [asset.asset_code]);
    transfers.slice(0, Math.max(transfers.length - logged("ASSET_TRANSFERRED"), 0)).forEach((t) => timeline.push({
      event_type: "ASSET_TRANSFERRED",
      description: `Asset transferred from ${t.from_emp_code} to ${t.to_emp_code}`,
      performed_by: "IT Admin",
      event_date: t.created_at || t.transfer_date,
    }));

    timeline.sort(
      (a, b) => new Date(b.event_date) - new Date(a.event_date)
    );

    return new Response(
      JSON.stringify({
        asset,
        timeline,
      }),
      { status: 200 }
    );
  } catch (err) {
    console.error("GET asset history error:", err?.code || "ERROR");
    return new Response(
      JSON.stringify({ message: "Failed to load asset history" }),
      { status: 500 }
    );
  }
}