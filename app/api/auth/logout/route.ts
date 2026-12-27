import { NextResponse } from "next/server";
import {
  applyNoStoreHeaders,
  clearSessionCookieOnResponse,
} from "@/lib/auth-config";

export async function POST() {
  try {
    const response = NextResponse.json({
      success: true,
      message: "Signed out successfully.",
    });
    clearSessionCookieOnResponse(response);
    return applyNoStoreHeaders(response);
  } catch (error) {
    console.error(
      "Logout API error:",
      error instanceof Error ? error.message : "unknown error"
    );
    return applyNoStoreHeaders(
      NextResponse.json(
        { success: false, message: "Unable to sign out." },
        { status: 500 }
      )
    );
  }
}
