import { validPage, invalid } from "@/lib/security.mjs";
import pool from "@/lib/db";
import { checkPermission } from "@/lib/auth";

export async function GET(req) {
  const auth = await checkPermission(req, "view_history");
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
      whereClauses.push("(asset_code LIKE ? OR description LIKE ? OR performed_by LIKE ? OR event_type LIKE ?)");
      const searchWild = `%${search}%`;
      queryParams.push(searchWild, searchWild, searchWild, searchWild);
    }

    const whereSql = whereClauses.length > 0 ? " WHERE " + whereClauses.join(" AND ") : "";

    if (!hasPage) {
      const query = `
        SELECT id, event_type, asset_code, description, performed_by, created_at
        FROM asset_history
        ${whereSql}
        ORDER BY created_at DESC
      `;
      const [rows] = await pool.query(query, queryParams);
      return new Response(JSON.stringify(rows), { status: 200 });
    }

    // Get total count
    const countQuery = `SELECT COUNT(*) AS total FROM asset_history ${whereSql}`;
    const [[{ total }]] = await pool.query(countQuery, queryParams);


    // Get paginated rows
    const query = `
      SELECT id, event_type, asset_code, description, performed_by, created_at
      FROM asset_history
      ${whereSql}
      ORDER BY created_at DESC
      LIMIT ? OFFSET ?
    `;

    const offset = (page - 1) * limit;
    const [rows] = await pool.query(query, [...queryParams, limit, offset]);

    return new Response(JSON.stringify({ data: rows, total }), { status: 200 });
  } catch (err) {
    console.error("GET /api/history error:", err?.code || "ERROR");
    return new Response(
      JSON.stringify({ message: "Failed to fetch history" }),
      { status: 500 }
    );
  }
}