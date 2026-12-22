import { validPage, invalid } from "@/lib/security.mjs";
// src/app/api/users/list/route.js

import pool from "@/lib/db";
import { checkPermission } from "@/lib/auth";
import { NextResponse } from "next/server";

/**
 * GET /api/users/list
 * Returns all users. Requires manage_users permission.
 */
export async function GET(req) {
  try {
    const permCheck = await checkPermission(req, "manage_users");
    if (!permCheck.ok) {
      return NextResponse.json({ message: permCheck.error }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    if (!validPage(searchParams)) return invalid();
    const hasPage = searchParams.has("page");
    const page = parseInt(searchParams.get("page") || "1", 10);
    const limit = parseInt(searchParams.get("limit") || "10", 10);
    const search = searchParams.get("search") || "";

    let whereClauses = [];
    let queryParams = [];

    if (search.trim()) {
      whereClauses.push("(u.email LIKE ? OR u.first_name LIKE ? OR u.last_name LIKE ? OR u.department LIKE ? OR r.name LIKE ?)");
      const searchWild = `%${search}%`;
      queryParams.push(searchWild, searchWild, searchWild, searchWild, searchWild);
    }

    const whereSql = whereClauses.length > 0 ? " WHERE " + whereClauses.join(" AND ") : "";

    if (!hasPage) {
      const query = `
        SELECT u.id, u.email, u.first_name, u.last_name, u.department,
                r.name AS role, u.status, u.must_change_password, u.created_at
        FROM users u
        INNER JOIN roles r ON u.role_id = r.id
        ${whereSql}
        ORDER BY u.created_at DESC
      `;
      const [users] = await pool.query(query, queryParams);
      return NextResponse.json(users, { status: 200 });
    }

    // Get total count
    const countQuery = `
      SELECT COUNT(*) AS total
      FROM users u
      INNER JOIN roles r ON u.role_id = r.id
      ${whereSql}
    `;
    const [[{ total }]] = await pool.query(countQuery, queryParams);


    // Get paginated rows
    const query = `
      SELECT u.id, u.email, u.first_name, u.last_name, u.department,
              r.name AS role, u.status, u.must_change_password, u.created_at
       FROM users u
       INNER JOIN roles r ON u.role_id = r.id
       ${whereSql}
       ORDER BY u.created_at DESC
       LIMIT ? OFFSET ?
    `;

    const offset = (page - 1) * limit;
    const [users] = await pool.query(query, [...queryParams, limit, offset]);

    return NextResponse.json({ data: users, total }, { status: 200 });
  } catch (err) {
    console.error("GET /api/users/list error:", err?.code || "ERROR");
    return NextResponse.json({ message: "Server error" }, { status: 500 });
  }
}

