import { readBody, invalid, validPage, blank, dateOnly, dbFailure } from "@/lib/security.mjs";
// api/software/route.js

import pool from "@/lib/db";
import { checkPermission, denied } from "@/lib/auth";
import { logHistory } from "@/lib/history";

/* ============================
   GET — List software
   - Default → All software
   - ?available=true → Only remaining seats
   - ?asset_id=1 → Exclude already assigned
============================ */
export async function GET(req) {
  const auth = await checkPermission(req, "view_software");
  if (!auth.ok)
    return denied(auth);

  try {
    const { searchParams } = new URL(req.url);
    if (!validPage(searchParams)) return invalid();
    const hasPage = searchParams.has("page");

    const assetId = searchParams.get("asset_id");
    const showKeys = (await checkPermission(req, "manage_software")).ok;
    const onlyAvailable = searchParams.get("available") === "true";
    const page = parseInt(searchParams.get("page") || "1", 10);
    const limit = parseInt(searchParams.get("limit") || "10", 10);
    const search = searchParams.get("search") || "";

    let whereClauses = ["s.deleted_at IS NULL"];
    let queryParams = [];

    if (onlyAvailable) {
      whereClauses.push("s.seats_used < s.seats_total");
    }

    if (assetId) {
      whereClauses.push(`
        s.id NOT IN (
          SELECT sa.software_id
          FROM software_assignments sa
          WHERE sa.asset_id = ?
          AND sa.removed_at IS NULL
        )
      `);
      queryParams.push(assetId);
    }

    if (search.trim()) {
      whereClauses.push("(s.name LIKE ? OR s.vendor LIKE ?)");
      const searchWild = `%${search}%`;
      queryParams.push(searchWild, searchWild);
    }

    const whereSql = " WHERE " + whereClauses.join(" AND ");

    if (!hasPage) {
      let query = `
        SELECT
          s.id, s.name, s.version, s.vendor, s.license_type, ${showKeys ? "s.license_key" : "NULL AS license_key"},
          s.purchase_date, s.expiry_date, s.seats_total, s.seats_used, s.created_at
        FROM software s
        ${whereSql}
        ORDER BY s.created_at DESC
      `;
      const [rows] = await pool.query(query, queryParams);
      return new Response(JSON.stringify(rows), { status: 200 });
    }

    // Get total count
    const countQuery = `SELECT COUNT(*) AS total FROM software s ${whereSql}`;
    const [[{ total }]] = await pool.query(countQuery, queryParams);


    // Get paginated rows
    let query = `
      SELECT
        s.id,
        s.name,
        s.version,
        s.vendor,
        s.license_type,
        ${showKeys ? "s.license_key" : "NULL AS license_key"},
        s.purchase_date,
        s.expiry_date,
        s.seats_total,
        s.seats_used,
        s.created_at
      FROM software s
      ${whereSql}
      ORDER BY s.created_at DESC
      LIMIT ? OFFSET ?
    `;

    const offset = (page - 1) * limit;
    const [rows] = await pool.query(query, [...queryParams, limit, offset]);

    return new Response(JSON.stringify({ data: rows, total }), { status: 200 });

  } catch (err) {
    console.error("GET /api/software error:", err?.code || "ERROR");
    return new Response(
      JSON.stringify({ message: "Failed to fetch software" }),
      { status: 500 }
    );
  }
}



/* ============================
   POST — Register software
============================ */
export async function POST(req) {
  const auth = await checkPermission(req, "manage_software");
  if (!auth.ok)
    return denied(auth);

  try {
    const body = await readBody(req);
    if (!body) return invalid();
    const data = body;

    if (blank(data.name)) {
      return new Response(JSON.stringify({ message: "Software name required" }), { status: 400 });
    }
    const seats = Number(data.seats_total || 1);
    const dates = [data.purchase_date, data.expiry_date].map(dateOnly);
    if (!Number.isSafeInteger(seats) || seats < 1 || dates.includes(undefined)) {
      return Response.json({ message: "Check the seats and dates" }, { status: 400 });
    }

    const [result] = await pool.query(
      `
      INSERT INTO software
      (name, version, vendor, license_type, license_key,
       purchase_date, expiry_date, seats_total, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
      [
        data.name,
        data.version || null,
        data.vendor || null,
        data.license_type || "PERPETUAL",
        data.license_key || null,
        dates[0],
        dates[1],
        seats,
        data.notes || null,
      ]
    );

    await logHistory({
      eventType: "SOFTWARE_REGISTERED",
      description: `Software registered: ${data.name}`,
      performedBy: auth.user?.email,
    });

    return new Response(
      JSON.stringify({
        message: "Software registered",
        id: result.insertId,
      }),
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/software error:", err?.code || "ERROR");
    return dbFailure(err, "Failed to register software", "This license key already exists");
  }
}