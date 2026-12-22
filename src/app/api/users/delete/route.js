import { readBody, invalid } from "@/lib/security.mjs";
// src/app/api/users/delete/route.js

import pool from "@/lib/db";
import { checkPermission, canManageAccount } from "@/lib/auth";
import { NextResponse } from "next/server";

/**
 * DELETE /api/users/delete
 * Deactivates (status = 'inactive') or permanently deletes a user.
 * Requires manage_users permission.
 */
export async function DELETE(req) {
  try {
    const permCheck = await checkPermission(req, "manage_users");
    if (!permCheck.ok) {
      return NextResponse.json({ message: permCheck.error }, { status: 403 });
    }

    const body = await readBody(req);
    if (!body) return invalid();
    const { userId, permanent } = body;
    if (!userId) return invalid();
    if (!await canManageAccount(permCheck.user, userId)) {
      return NextResponse.json({ message: "Restricted account change" }, { status: 403 });
    }


    // Prevent self-deactivation / self-deletion
    if (userId === permCheck.user.id) {
      return NextResponse.json(
        { message: "You cannot deactivate or delete your own account" },
        { status: 400 }
      );
    }

    if (permanent) {
      // Clear references in created_by to avoid constraint issues
      await pool.query("UPDATE users SET created_by = NULL WHERE created_by = ?", [userId]);
      const [res] = await pool.query("DELETE FROM users WHERE id = ?", [userId]);
      if (res.affectedRows === 0) {
        return NextResponse.json({ message: "User not found" }, { status: 404 });
      }
      return NextResponse.json(
        { message: "User permanently deleted" },
        { status: 200 }
      );
    } else {
      await pool.query(
        "UPDATE users SET status = 'inactive' WHERE id = ?",
        [userId]
      );
      return NextResponse.json(
        { message: "User deactivated successfully" },
        { status: 200 }
      );
    }
  } catch (err) {
    console.error("DELETE /api/users/delete error:", err?.code || "ERROR");
    return NextResponse.json({ message: "Server error" }, { status: 500 });
  }
}

