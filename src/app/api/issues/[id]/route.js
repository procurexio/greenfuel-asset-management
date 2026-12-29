import { readBody, invalid, routeId, blank, dbFailure } from "@/lib/security.mjs";
import pool from "@/lib/db";
import { checkPermission, denied } from "@/lib/auth";

const EDITABLE = [
  "employee_name", "emp_code", "department", "division", "designation", "location", "phone", "email",
  "ip_address", "os_software", "hostname", "remarks", "terms", "os_name", "os_version", "office_version",
  "antivirus", "windows_update", "local_admin_removed", "printer_configured", "sap", "backup_configured",
  "zip_7", "chrome", "onedrive", "laptop_bag", "rmm_agent", "physical_condition",
];

export async function GET(req, context) {
  const auth = await checkPermission(req, "view_issues");
  if (!auth.ok) {
    return denied(auth);
  }

  try {
    const id = await routeId(context);
    if (!id) return invalid();

    const [rows] = await pool.query(
      `SELECT *
       FROM issues
       WHERE id = ?
       LIMIT 1`,
      [id]
    );

    if (rows.length === 0) {
      return new Response(
        JSON.stringify({ message: "Issue not found" }),
        { status: 404 }
      );
    }

    return new Response(JSON.stringify(rows[0]), { status: 200 });
  } catch (err) {
    console.error("GET issue by id error:", err?.code || "ERROR");
    return new Response(
      JSON.stringify({ message: "Failed to fetch issue" }),
      { status: 500 }
    );
  }
}

export async function PUT(req, context) {
  const auth = await checkPermission(req, "manage_issues");
  if (!auth.ok) {
    return denied(auth);
  }


  try {
    const id = await routeId(context);
    const data = await readBody(req);
    if (!id || !data) return invalid();

    // The asset itself is changed through return and transfer, never here.
    const fields = EDITABLE.filter((field) => data[field] !== undefined);
    if (!fields.length) return invalid();
    if (["employee_name", "emp_code"].some((field) => fields.includes(field) && blank(data[field]))) {
      return Response.json({ message: "Employee name and code are required" }, { status: 400 });
    }

    const [result] = await pool.query(
      `UPDATE issues SET ${fields.map((field) => `${field} = ?`).join(", ")} WHERE id = ?`,
      [...fields.map((field) => data[field]), id]
    );
    if (!result.affectedRows) return Response.json({ message: "Issue not found" }, { status: 404 });

    return new Response(
      JSON.stringify({ message: "Issue updated successfully" }),
      { status: 200 }
    );
  } catch (err) {
    console.error("PUT issue error:", err?.code || "ERROR");
    return dbFailure(err, "Failed to update issue");
  }
}
