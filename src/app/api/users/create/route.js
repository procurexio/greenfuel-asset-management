import { readBody, invalid, throttle } from "@/lib/security.mjs";
// src/app/api/users/create/route.js

import pool from "@/lib/db";
import bcrypt from "bcryptjs";
import { checkPermission, canManageAccount } from "@/lib/auth";
import { generateTempPassword } from "@/lib/password";
import { sendWelcomeEmail } from "@/lib/email";
import { NextResponse } from "next/server";

/**
 * POST /api/users/create
 * Admin creates a new user with a specified role.
 * The system generates a temporary password and emails the user.
 */
export async function POST(req) {
  try {
    const permCheck = await checkPermission(req, "manage_users");
    if (!permCheck.ok) {
      return NextResponse.json({ message: permCheck.error }, { status: 403 });
    }

    const body = await readBody(req);
    if (!body) return invalid();
    const { email, first_name, last_name, role_name, department } = body;
    if (typeof email !== "string" || email.length > 254 || !/^[^\s@,;<>]+@[^\s@,;<>]+$/.test(email)) return invalid();
    if (!await canManageAccount(permCheck.user, null, role_name)) {
      return NextResponse.json({ message: "Restricted account change" }, { status: 403 });
    }
    const blocked = throttle(req, "users/create", permCheck.user.id, 15);
    if (blocked) return blocked;

    if (!email || !role_name) {
      return NextResponse.json(
        { message: "email and role_name are required" },
        { status: 400 }
      );
    }

    // Resolve role
    const [roleRows] = await pool.query(
      "SELECT id FROM roles WHERE name = ?",
      [role_name]
    );
    if (!roleRows.length) {
      return NextResponse.json({ message: "Invalid role" }, { status: 400 });
    }
    const roleId = roleRows[0].id;

    // Generate and hash temporary password
    const tempPassword = generateTempPassword();
    const passwordHash = await bcrypt.hash(tempPassword, 12);

    // Insert user
    const [result] = await pool.query(
      `INSERT INTO users
         (email, passwordHash, role_id, first_name, last_name, department,
          status, must_change_password, created_by)
       VALUES (?, ?, ?, ?, ?, ?, 'active', 1, ?)`,
      [
        email,
        passwordHash,
        roleId,
        first_name || null,
        last_name || null,
        department || null,
        permCheck.user.id,
      ]
    );

    let delivered = false;
    try {
      await sendWelcomeEmail({
        to: email,
        firstName: first_name || email,
        tempPassword,
        role: role_name,
      });
      delivered = true;
    } catch (emailError) {
      console.error("Failed to send welcome email:", emailError?.code || "ERROR");
    }

    return NextResponse.json(
      {
        message: "User created successfully",
        userId: result.insertId,
        ...(delivered ? {} : { tempPassword }),
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/users/create error:", err?.code || "ERROR");
    if (err.code === "ER_DUP_ENTRY") {
      return NextResponse.json(
        { message: "A user with that email already exists" },
        { status: 409 }
      );
    }
    return NextResponse.json({ message: "Server error" }, { status: 500 });
  }
}
