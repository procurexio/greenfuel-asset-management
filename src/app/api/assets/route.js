import { readBody, invalid, validPage, blank, dateOnly, amountOf, dbFailure } from "@/lib/security.mjs";
import pool from "@/lib/db";
import { checkPermission, denied } from "@/lib/auth";
import { logHistory } from "@/lib/history";

export async function GET(req) {
  const auth = await checkPermission(req, "view_assets");
  if (!auth.ok) {
    return denied(auth);
  }

  try {
    const { searchParams } = new URL(req.url);
    const availableOnly = searchParams.get("available") === "true";
    if (!validPage(searchParams)) return invalid();
    const hasPage = searchParams.has("page");


    const page = parseInt(searchParams.get("page") || "1", 10);
    const limit = parseInt(searchParams.get("limit") || "10", 10);
    const search = searchParams.get("search") || "";
    const status = searchParams.get("status") || "ALL";

    let whereClauses = [];
    let queryParams = [];

    if (availableOnly) {
      whereClauses.push("a.status = 'IN_STOCK'");
    } else if (status !== "ALL") {
      whereClauses.push("a.status = ?");
      queryParams.push(status);
    }

    if (search.trim()) {
      whereClauses.push("(a.asset_code LIKE ? OR a.serial_no LIKE ? OR a.make LIKE ? OR a.model LIKE ? OR a.vendor LIKE ?)");
      const searchWild = `%${search}%`;
      queryParams.push(searchWild, searchWild, searchWild, searchWild, searchWild);
    }

    const whereSql = whereClauses.length > 0 ? " WHERE " + whereClauses.join(" AND ") : "";

    if (!hasPage) {
      let query = `
        SELECT
          a.id,
          a.asset_code,
          a.make,
          a.model,
          a.serial_no,
          a.po_no,
          a.invoice_no,
          a.invoice_date,
          a.amount,
          a.vendor,
          a.warranty_years,
          a.warranty_start,
          a.warranty_end,
          a.status,
          a.created_at,
          (
            SELECT i.id
            FROM issues i
            WHERE i.asset_code = a.asset_code
            ORDER BY i.created_at DESC
            LIMIT 1
          ) AS issue_id
        FROM assets a
        ${whereSql}
        ORDER BY a.created_at DESC
      `;
      const [rows] = await pool.query(query, queryParams);
      return new Response(JSON.stringify(rows), { status: 200 });
    }

    // Get total count
    const countQuery = `SELECT COUNT(*) AS total FROM assets a ${whereSql}`;
    const [[{ total }]] = await pool.query(countQuery, queryParams);


    // Get paginated rows
    let query = `
      SELECT
        a.id,
        a.asset_code,
        a.make,
        a.model,
        a.serial_no,
        a.po_no,
        a.invoice_no,
        a.invoice_date,
        a.amount,
        a.vendor,
        a.warranty_years,
        a.warranty_start,
        a.warranty_end,
        a.status,
        a.created_at,

        /* Latest issue only (if issued) */
        (
          SELECT i.id
          FROM issues i
          WHERE i.asset_code = a.asset_code
          ORDER BY i.created_at DESC
          LIMIT 1
        ) AS issue_id

      FROM assets a
      ${whereSql}
      ORDER BY a.created_at DESC
      LIMIT ? OFFSET ?
    `;

    const offset = (page - 1) * limit;
    const [rows] = await pool.query(query, [...queryParams, limit, offset]);

    return new Response(JSON.stringify({ data: rows, total }), { status: 200 });
  } catch (err) {
    console.error("GET /api/assets error:", err?.code || "ERROR");
    return new Response(
      JSON.stringify({ message: "Failed to fetch assets" }),
      { status: 500 }
    );
  }
}


/* ============================
   POST — Register asset
=========================== */
export async function POST(req) {
  const auth = await checkPermission(req, "manage_assets");
  if (!auth.ok) {
    return denied(auth);
  }


  try {
    const body = await readBody(req);
    if (!body) return invalid();
    const data = body;

    const required = ["asset_code", "serial_no"];
    for (const field of required) {
      if (blank(data[field])) {
        return new Response(
          JSON.stringify({ message: `Missing field: ${field}` }),
          { status: 400 }
        );
      }
    }

    const dates = [data.invoice_date, data.warranty_start, data.warranty_end].map(dateOnly);
    const numbers = [data.amount, data.warranty_years].map(amountOf);
    if ([...dates, ...numbers].includes(undefined)) {
      return Response.json({ message: "Check the dates and numbers" }, { status: 400 });
    }

    const query = `
      INSERT INTO assets (
        asset_code,
        make,
        model,
        serial_no,
        po_no,
        invoice_no,
        invoice_date,
        amount,
        vendor,
        warranty_years,
        warranty_start,
        warranty_end,
        status
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'IN_STOCK')
    `;

    const values = [
      data.asset_code,
      data.make || null,
      data.model || null,
      data.serial_no,
      data.po_no || null,
      data.invoice_no || null,
      dates[0],
      numbers[0],
      data.vendor || null,
      numbers[1],
      dates[1],
      dates[2],
    ];

    const [result] = await pool.query(query, values);

    await logHistory({
      eventType: "ASSET_REGISTERED",
      assetCode: data.asset_code,
      assetId: result.insertId,
      description: `Asset ${data.asset_code} registered`,
      performedBy: auth.user?.email || "System",
    });

    return new Response(
      JSON.stringify({
        message: "Asset created successfully",
        id: result.insertId,
      }),
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/assets error:", err?.code || "ERROR");
    return dbFailure(err, "Failed to create asset", "That asset code or serial number is already registered");
  }
}
