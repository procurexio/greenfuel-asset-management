import { readBody, invalid, throttle } from "@/lib/security.mjs";
import { cookieOptions, signSession } from "@/lib/auth";
// src/app/api/auth/route.js

import pool from "@/lib/db";
import bcrypt from "bcryptjs";

import { NextResponse } from "next/server";

export async function POST(req) {
  try {
    const body = await readBody(req);
    if (!body) return invalid();
    const { email, password } = body;
    if (typeof email !== "string" || !email.trim() || email.length > 254 || !password) return invalid();
    const blocked = throttle(req, "auth", email.trim().toLowerCase(), 12);
    if (blocked) return blocked;

    if (!process.env.JWT_SECRET) {
      console.error("JWT_SECRET is not defined!");
      return NextResponse.json(
        { message: "Server configuration error" },
        { status: 500 }
      );
    }

    const [userRows] = await pool.execute(
      `SELECT u.id, u.email, u.passwordHash, u.must_change_password,
              u.first_name, u.last_name, r.name AS role
       FROM users u
       INNER JOIN roles r ON u.role_id = r.id
       WHERE u.email = ? AND u.status = 'active'`,
      [email]
    );

    const user = userRows[0];
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return NextResponse.json(
        { message: "Invalid email or password" },
        { status: 401 }
      );
    }

    const mustChangePassword = Boolean(user.must_change_password);

    const token = signSession(user);

    const response = NextResponse.json(
      {
        message: "Login successful",
        success: true,
        must_change_password: mustChangePassword,
      },
      { status: 200 }
    );

    response.cookies.set({ ...cookieOptions, value: token });

    return response;
  } catch (err) {
    console.error("Auth error:", err?.code || "ERROR");
    return NextResponse.json(
      { message: "Server error" },
      { status: 500 }
    );
  }
}
