import { readBody, invalid, validPage } from "@/lib/security.mjs";
import pool from "@/lib/db";
import { checkPermission } from "@/lib/auth";
import { logHistory } from "@/lib/history";

/* ============================
   GET — All transfers
============================ */
export async function GET(req) {
  const auth = await checkPermission(req, "view_transfers");
  if (!auth.ok) {
    return new Response(JSON.stringify({ message: auth.error }), { status: auth.error === "Unauthorized" ? 401 : 403 });
  }

  try {
    const { searchParams } = new URL(req.url);
    if (!validPage(searchParams)) return invalid();
    const hasPage = searchParams.has("page");
    const page = parseInt(searchParams.get("page") || "1", 10);
    const limit = parseInt(searchParams.get("limit") || "10", 10);
    const search = searchParams.get("search") || "";

    let whereClauses = [];
    let queryParams = [];

    if (search.trim()) {
      whereClauses.push("(t.asset_code LIKE ? OR a.make LIKE ? OR a.model LIKE ?)");
      const searchWild = `%${search}%`;
      queryParams.push(searchWild, searchWild, searchWild);
    }

    const whereSql = whereClauses.length > 0 ? " WHERE " + whereClauses.join(" AND ") : "";

    if (!hasPage) {
      const query = `
        SELECT 
          t.id,
          t.asset_code,
          t.from_emp_code,
          t.to_emp_code,
          t.transfer_date,
          t.status,
          a.make,
          a.model,
          a.serial_no
        FROM transfers t
        LEFT JOIN assets a ON a.asset_code = t.asset_code
        ${whereSql}
        ORDER BY t.created_at DESC
      `;
      const [rows] = await pool.query(query, queryParams);
      return new Response(JSON.stringify(rows), { status: 200 });
    }

    // Get total count
    const countQuery = `
      SELECT COUNT(*) AS total
      FROM transfers t
      LEFT JOIN assets a ON a.asset_code = t.asset_code
      ${whereSql}
    `;
    const [[{ total }]] = await pool.query(countQuery, queryParams);


    // Get paginated rows
    const query = `
      SELECT 
        t.id,
        t.asset_code,
        t.from_emp_code,
        t.to_emp_code,
        t.transfer_date,
        t.status,
        a.make,
        a.model,
        a.serial_no
      FROM transfers t
      LEFT JOIN assets a ON a.asset_code = t.asset_code
      ${whereSql}
      ORDER BY t.created_at DESC
      LIMIT ? OFFSET ?
    `;

    const offset = (page - 1) * limit;
    const [rows] = await pool.query(query, [...queryParams, limit, offset]);

    return new Response(JSON.stringify({ data: rows, total }), { status: 200 });
  } catch (err) {
    console.error("GET /api/transfers error:", err?.code || "ERROR");
    return new Response(
      JSON.stringify({ message: "Failed to fetch transfers" }),
      { status: 500 }
    );
  }
}


/* ============================
   POST — Transfer asset immediately
============================ */
export async function POST(req) {
  const auth = await checkPermission(req, "manage_transfers");
  if (!auth.ok) {
    return new Response(JSON.stringify({ message: auth.error }), { status: auth.error === "Unauthorized" ? 401 : 403 });
  }


  const body = await readBody(req);
  if (!body) return invalid();
  const data = body;
  if (!data.asset_code || !data.to_emp_code || !data.from_emp_code) return invalid();

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    /* 1️⃣ Validate asset */
    const [[asset]] = await conn.query(
      `SELECT status FROM assets WHERE asset_code = ? FOR UPDATE`,
      [data.asset_code]
    );

    if (!asset || asset.status !== "ISSUED") {
      await conn.rollback();
      return new Response(
        JSON.stringify({ message: "Only ISSUED assets can be transferred" }),
        { status: 409 }
      );
    }

    const [owners] = await conn.execute(
      "SELECT emp_code FROM issues WHERE asset_code = ? FOR UPDATE", [data.asset_code]
    );
    const [[recipient]] = await conn.execute(
      "SELECT emp_code, employee_name, department, division, location, designation, phone, email FROM issues WHERE emp_code = ? ORDER BY id DESC LIMIT 1",
      [data.to_emp_code]
    );
    if (owners.length !== 1 || !recipient ||
        String(owners[0].emp_code) !== String(data.from_emp_code) ||
        String(owners[0].emp_code) === String(recipient.emp_code)) {
      await conn.rollback();
      return Response.json({ message: "Ownership or recipient changed. Refresh the form." }, { status: 409 });
    }

    await conn.query(
      `INSERT INTO transfers
       (from_emp_code, to_emp_code, asset_code, transfer_date, status)
       VALUES (?, ?, ?, CURDATE(), 'COMPLETED')`,
      [data.from_emp_code, data.to_emp_code, data.asset_code]
    );

    /* 3️⃣ Update issue ownership */
    await conn.query(
      `UPDATE issues
       SET emp_code = ?, employee_name = ?, department = ?, division = ?, location = ?,
           designation = ?, phone = ?, email = ?
       WHERE asset_code = ?`,
      [
        recipient.emp_code, recipient.employee_name, recipient.department,
        recipient.division, recipient.location, recipient.designation, recipient.phone, recipient.email,
        data.asset_code,
      ]
    );

    /* 4️⃣ History */
    await logHistory({
      eventType: "ASSET_TRANSFERRED",
      assetCode: data.asset_code,
      description: `Asset transferred from ${data.from_emp_code} to ${data.to_emp_code}`,
      performedBy: auth.user?.email || "IT Admin",
    }, conn);

    await conn.commit();

    return new Response(
      JSON.stringify({ message: "Asset transferred successfully" }),
      { status: 201 }
    );
  } catch (err) {
    await conn.rollback();
    console.error("POST /api/transfers error:", err?.code || "ERROR");
    return new Response(
      JSON.stringify({ message: "Failed to transfer asset" }),
      { status: 500 }
    );
  } finally {
    conn.release();
  }
}
