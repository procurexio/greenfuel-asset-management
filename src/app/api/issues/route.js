import { readBody, invalid, validPage, blank, dbFailure } from "@/lib/security.mjs";
import pool from "@/lib/db";
import { checkPermission, denied } from "@/lib/auth";
import { logHistory } from "@/lib/history";

/* ============================
   GET — Fetch all issued assets
============================ */
export async function GET(req) {
  const auth = await checkPermission(req, "view_issues");
  if (!auth.ok) {
    return denied(auth);
  }

  try {
    const { searchParams } = new URL(req.url);
    if (!validPage(searchParams)) return invalid();
    const hasPage = searchParams.has("page");
    const page = parseInt(searchParams.get("page") || "1", 10);
    const limit = parseInt(searchParams.get("limit") || "10", 10);
    const search = searchParams.get("search") || "";

    let whereClauses = ["a.status = 'ISSUED'"];
    let queryParams = [];

    if (search.trim()) {
      whereClauses.push("(i.employee_name LIKE ? OR i.emp_code LIKE ? OR i.department LIKE ? OR i.asset_code LIKE ? OR i.serial_no LIKE ?)");
      const searchWild = `%${search}%`;
      queryParams.push(searchWild, searchWild, searchWild, searchWild, searchWild);
    }

    const whereSql = " WHERE " + whereClauses.join(" AND ");

    if (!hasPage) {
      const query = `
        SELECT
          i.id, i.employee_name, i.emp_code, i.department, i.division, i.designation,
          i.location, i.phone, i.hod, i.email, i.asset_type, i.asset_code, i.make_model,
          i.serial_no, i.ip_address, i.terms, i.remarks, i.created_at
        FROM issues i
        INNER JOIN assets a ON a.asset_code = i.asset_code
        ${whereSql}
        ORDER BY i.created_at DESC
      `;
      const [rows] = await pool.query(query, queryParams);
      return new Response(JSON.stringify(rows), { status: 200 });
    }

    // Get total count
    const countQuery = `
      SELECT COUNT(*) AS total
      FROM issues i
      INNER JOIN assets a ON a.asset_code = i.asset_code
      ${whereSql}
    `;
    const [[{ total }]] = await pool.query(countQuery, queryParams);


    // Get paginated rows
    const query = `
      SELECT
        i.id,
        i.employee_name,
        i.emp_code,
        i.department,
        i.division,
        i.designation,
        i.location,
        i.phone,
        i.hod,
        i.email,

        i.asset_type,
        i.asset_code,
        i.make_model,
        i.serial_no,
        i.ip_address,

        i.os_software,
        i.os_name,
        i.os_version,
        i.office_version,
        i.antivirus,
        i.windows_update,
        i.local_admin_removed,
        i.printer_configured,
        i.sap,
        i.backup_configured,
        i.zip_7,
        i.chrome,
        i.onedrive,
        i.laptop_bag,
        i.rmm_agent,
        i.hostname,
        i.physical_condition,

        i.terms,
        i.remarks,
        i.created_at
      FROM issues i
      INNER JOIN assets a
        ON a.asset_code = i.asset_code
      ${whereSql}
      ORDER BY i.created_at DESC
      LIMIT ? OFFSET ?
    `;

    const offset = (page - 1) * limit;
    const [rows] = await pool.query(query, [...queryParams, limit, offset]);

    return new Response(JSON.stringify({ data: rows, total }), { status: 200 });
  } catch (err) {
    console.error("GET /api/issues error:", err?.code || "ERROR");
    return new Response(
      JSON.stringify({ message: "Failed to fetch issues" }),
      { status: 500 }
    );
  }
}


/* ============================
   POST — Issue asset
============================ */
export async function POST(req) {
  const auth = await checkPermission(req, "manage_issues");
  if (!auth.ok) {
    return denied(auth);
  }


  const body = await readBody(req);
  if (!body) return invalid();
  const data = body;
  if ([data.asset_code, data.employee_name, data.emp_code].some(blank)) {
    return Response.json({ message: "Asset, employee name and employee code are required" }, { status: 400 });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [[asset]] = await conn.query(
      `SELECT status, make, model, serial_no FROM assets WHERE asset_code = ? FOR UPDATE`,
      [data.asset_code]
    );

    if (!asset) {
      await conn.rollback();
      return new Response(JSON.stringify({ message: "Asset not found" }), { status: 404 });
    }

    if (asset.status !== "IN_STOCK") {
      await conn.rollback();
      return new Response(
        JSON.stringify({ message: "Asset cannot be issued in current state" }),
        { status: 409 }
      );
    }

    await conn.query(
      `
      INSERT INTO issues (
        employee_name, emp_code, department, division, designation,
        location, phone, hod, email,

        asset_type, asset_code, make_model, serial_no, ip_address,

        os_software, os_name, os_version, office_version,
        antivirus, windows_update, local_admin_removed,
        printer_configured, sap, backup_configured,
        zip_7, chrome, onedrive, laptop_bag,
        rmm_agent, hostname, physical_condition,

        terms, remarks
      ) VALUES (
        ?, ?, ?, ?, ?, ?, ?, ?, ?,
        ?, ?, ?, ?, ?,
        ?, ?, ?, ?,
        ?, ?, ?,
        ?, ?, ?,
        ?, ?, ?, ?,
        ?, ?, ?,
        ?, ?
      )
      `,
      [
        data.employee_name,
        data.emp_code,
        data.department,
        data.division,
        data.designation,
        data.location,
        data.phone,
        data.hod,
        data.email,

        data.asset_type,
        data.asset_code,
        [asset.make, asset.model].filter(Boolean).join(" "),
        asset.serial_no,
        data.ip_address,

        data.os_software,
        data.os_name,
        data.os_version,
        data.office_version,
        data.antivirus,
        data.windows_update,
        data.local_admin_removed,
        data.printer_configured,
        data.sap,
        data.backup_configured,
        data.zip_7,
        data.chrome,
        data.onedrive,
        data.laptop_bag,
        data.rmm_agent,
        data.hostname,
        data.physical_condition,

        data.terms,
        data.remarks,
      ]
    );

    await conn.query(
      `UPDATE assets SET status = 'ISSUED' WHERE asset_code = ?`,
      [data.asset_code]
    );

    await logHistory({
      eventType: "ASSET_ISSUED",
      assetCode: data.asset_code,
      description: `Issued to ${data.employee_name} (${data.emp_code})`,
      performedBy: auth.user?.email || "IT Admin",
    }, conn);

    await conn.commit();

    return new Response(
      JSON.stringify({ message: "Issue created successfully" }),
      { status: 201 }
    );
  } catch (err) {
    await conn.rollback();
    console.error("POST /api/issues error:", err?.code || "ERROR");
    return dbFailure(err, "Failed to create issue");
  } finally {
    conn.release();
  }
}
