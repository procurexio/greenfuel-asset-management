import { readBody, invalid, throttle } from "@/lib/security.mjs";
import { cookieOptions, signSession } from "@/lib/auth";
// src/app/api/auth/change-password/route.js

import pool from "@/lib/db";
import bcrypt from "bcryptjs";

import { verifyAuth } from "@/lib/auth";
import { NextResponse } from "next/server";

/**
 * POST /api/auth/change-password
 * Allows an authenticated user to change their own password.
 * Body: { currentPassword: string, newPassword: string }
 * On first login, currentPassword is the temporary password.
 */
export async function POST(req) {
  try {
    const auth = await verifyAuth(req, { allowPending: true });
    if (!auth.ok) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const body = await readBody(req);
    if (!body) return invalid();
    const { currentPassword, newPassword } = body;
    const blocked = throttle(req, "auth/change-password", auth.user.id, 6);
    if (blocked) return blocked;

    if (!currentPassword || !newPassword) {
      return NextResponse.json(
        { message: "currentPassword and newPassword are required" },
        { status: 400 }
      );
    }

    if (newPassword === currentPassword || Buffer.byteLength(newPassword) > 72) {
      return NextResponse.json({ message: "Choose a different password of at most 72 bytes" }, { status: 400 });
    }
    if (newPassword.length < 8) {
      return NextResponse.json(
        { message: "New password must be at least 8 characters" },
        { status: 400 }
      );
    }

    // Fetch current password hash
    const [rows] = await pool.query(
      "SELECT id, passwordHash, must_change_password FROM users WHERE id = ?",
      [auth.user.id]
    );

    if (!rows.length) {
      return NextResponse.json({ message: "User not found" }, { status: 404 });
    }

    const user = rows[0];

    const isValid = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!isValid) {
      return NextResponse.json(
        { message: "Current password is incorrect" },
        { status: 401 }
      );
    }

    const newHash = await bcrypt.hash(newPassword, 12);

    const [result] = await pool.execute(
      "UPDATE users SET passwordHash = ?, must_change_password = 0 WHERE id = ? AND passwordHash = ? AND status = 'active'",
      [newHash, auth.user.id, user.passwordHash]
    );
    if (!result.affectedRows) return NextResponse.json({ message: "Sign in again" }, { status: 401 });
    const newToken = signSession({ ...auth.user, passwordHash: newHash });

    const response = NextResponse.json(
      { message: "Password changed successfully", success: true },
      { status: 200 }
    );

    response.cookies.set({ ...cookieOptions, value: newToken });

    return response;
  } catch (err) {
    console.error("POST /api/auth/change-password error:", err?.code || "ERROR");
    return NextResponse.json({ message: "Server error" }, { status: 500 });
  }
}
