import { invalid, routeId } from "@/lib/security.mjs";
import pool from "@/lib/db";
import { checkPermission, denied } from "@/lib/auth";
import { logHistory } from "@/lib/history";

export async function POST(req, context) {
  const auth = await checkPermission(req, "manage_issues");
  if (!auth.ok) {
    return denied(auth);
  }


  const id = await routeId(context);
  if (!id) return invalid();
  const conn = await pool.getConnection();

  try {
    await conn.beginTransaction();

    const [[issue]] = await conn.query(
      `SELECT asset_code FROM issues WHERE id = ?`,
      [id]
    );

    if (!issue) {
      await conn.rollback();
      return new Response(JSON.stringify({ message: "Issue not found" }), { status: 404 });
    }

    const [[asset]] = await conn.query(
      `SELECT status FROM assets WHERE asset_code = ? FOR UPDATE`,
      [issue.asset_code]
    );

    if (asset?.status !== "ISSUED") {
      await conn.rollback();
      return new Response(
        JSON.stringify({ message: "Asset is not currently issued" }),
        { status: 409 }
      );
    }

    await conn.query(
      `UPDATE assets SET status = 'IN_STOCK' WHERE asset_code = ?`,
      [issue.asset_code]
    );

    await conn.query(
      `DELETE FROM issues WHERE id = ?`,
      [id]
    );

    await logHistory({
      eventType: "ASSET_RETURNED",
      assetCode: issue.asset_code,
      description: "Asset returned to inventory",
      performedBy: auth.user?.email || "IT Admin",
    }, conn);

    await conn.commit();

    return new Response(
      JSON.stringify({ message: "Asset returned successfully" }),
      { status: 200 }
    );
  } catch (err) {
    await conn.rollback();
    console.error("issues/[id]/return operation failed", err?.code || "ERROR");
    return new Response(
      JSON.stringify({ message: "Failed to return asset" }),
      { status: 500 }
    );
  } finally {
    conn.release();
  }
}
