import pool from "@/lib/db";
import { checkPermission } from "@/lib/auth";

export async function GET(req) {
  const auth = await checkPermission(req, "view_dashboard");
  if (!auth.ok) {
    return new Response(
      JSON.stringify({ message: auth.error }),
      { status: auth.error === "Unauthorized" ? 401 : 403 }
    );
  }


  try {
    const [[{ totalAssets }]] = await pool.query(
      `SELECT COUNT(*) AS totalAssets FROM assets`
    );

    const [[{ issuedAssets }]] = await pool.query(
      `SELECT COUNT(*) AS issuedAssets FROM assets WHERE status = 'ISSUED'`
    );

    const [[{ garbageAssets }]] = await pool.query(
      `SELECT COUNT(*) AS garbageAssets FROM assets WHERE status = 'GARBAGE'`
    );

    const [[{ inStockAssets }]] = await pool.query(
      `SELECT COUNT(*) AS inStockAssets FROM assets WHERE status = 'IN_STOCK'`
    );

    return new Response(
      JSON.stringify({
        totalAssets,
        issuedAssets,
        inStockAssets,
        garbageAssets,
      }),
      { status: 200 }
    );
  } catch (err) {
    console.error("Dashboard stats error:", err);
    return new Response(
      JSON.stringify({ message: "Failed to load dashboard stats" }),
      { status: 500 }
    );
  }
}
