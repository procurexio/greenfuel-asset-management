import { cookieOptions } from "@/lib/auth";
// src/app/api/auth/logout/route.js

import { NextResponse } from "next/server";

export async function POST() {
  const response = NextResponse.json(
    { message: "Logged out" },
    { status: 200 }
  );

  response.cookies.set({ ...cookieOptions, value: "", maxAge: 0 });

  return response;
}