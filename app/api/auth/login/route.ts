import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { SignJWT } from "jose";
import clientPromise from "@/lib/mongodb";
import {
  REMEMBER_ME_MAX_AGE_SECONDS,
  SESSION_COOKIE_NAME,
  SESSION_MAX_AGE_SECONDS,
  applyNoStoreHeaders,
  getAuthSecretBytes,
  getSessionCookieOptions,
  normalizeRole,
} from "@/lib/auth-config";

export async function POST(request: Request) {
  try {
    const secretBytes = getAuthSecretBytes();
    if (!secretBytes) {
      return applyNoStoreHeaders(
        NextResponse.json(
          { success: false, message: "Authentication is not configured." },
          { status: 500 }
        )
      );
    }

    let body: { email?: unknown; password?: unknown; rememberMe?: unknown };
    try {
      body = await request.json();
    } catch {
      return applyNoStoreHeaders(
        NextResponse.json(
          { success: false, message: "Invalid login request payload." },
          { status: 400 }
        )
      );
    }

    const { email, password, rememberMe } = body;

    if (
      typeof email !== "string" ||
      typeof password !== "string" ||
      !email.trim() ||
      !password
    ) {
      return applyNoStoreHeaders(
        NextResponse.json(
          { success: false, message: "Enter your email and password." },
          { status: 400 }
        )
      );
    }

    const normalizedEmail = email.trim().toLowerCase();

    const client = await clientPromise;
    const db = client.db("sead");

    const user = await db.collection("users").findOne({
      email: normalizedEmail,
      isActive: true,
    });

    if (!user || typeof user.passwordHash !== "string") {
      return applyNoStoreHeaders(
        NextResponse.json(
          { success: false, message: "Invalid email or password." },
          { status: 401 }
        )
      );
    }

    const passwordMatches = await bcrypt.compare(password, user.passwordHash);

    if (!passwordMatches) {
      return applyNoStoreHeaders(
        NextResponse.json(
          { success: false, message: "Invalid email or password." },
          { status: 401 }
        )
      );
    }

    const normalizedRole = normalizeRole(user.role);
    const maxAge =
      rememberMe === true
        ? REMEMBER_ME_MAX_AGE_SECONDS
        : SESSION_MAX_AGE_SECONDS;
    const expirationTime = rememberMe === true ? "30d" : "7d";

    const token = await new SignJWT({
      role: normalizedRole,
      email: user.email,
    })
      .setProtectedHeader({ alg: "HS256" })
      .setSubject(user._id.toString())
      .setIssuedAt()
      .setExpirationTime(expirationTime)
      .sign(secretBytes);

    const response = NextResponse.json({
      success: true,
      message: "Login successful.",
      user: {
        fullName: user.fullName,
        email: user.email,
        role: normalizedRole,
      },
    });

    response.cookies.set(
      SESSION_COOKIE_NAME,
      token,
      getSessionCookieOptions(maxAge)
    );

    return applyNoStoreHeaders(response);
  } catch (error) {
    console.error(
      "Login API error:",
      error instanceof Error ? error.message : "unknown error"
    );

    return applyNoStoreHeaders(
      NextResponse.json(
        { success: false, message: "Unable to complete login." },
        { status: 500 }
      )
    );
  }
}
