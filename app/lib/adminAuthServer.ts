import "server-only";

import { NextRequest, NextResponse } from "next/server";
import { adminAuth } from "@/app/lib/firebaseAdmin";

export function privateAdminJson(data: unknown, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: {
      "Cache-Control": "private, no-store, max-age=0",
      Vary: "Authorization",
    },
  });
}

export type VerifyAdminResult =
  | {
      ok: true;
      uid: string;
      email: string | null;
    }
  | {
      ok: false;
      response: NextResponse;
    };

/**
 * Verifies the Firebase ID token from the Authorization Bearer header,
 * enforces revocation/disabled checks, and confirms `claims.admin === true`.
 */
export async function verifyAdminRequest(
  req: NextRequest
): Promise<VerifyAdminResult> {
  const authHeader = req.headers.get("authorization") ?? "";
  if (!authHeader.startsWith("Bearer ")) {
    return {
      ok: false,
      response: privateAdminJson(
        { success: false, error: "Missing or invalid token" },
        401
      ),
    };
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return {
      ok: false,
      response: privateAdminJson(
        { success: false, error: "Missing or invalid token" },
        401
      ),
    };
  }

  try {
    const claims = await adminAuth.verifyIdToken(token, true);

    if (claims.admin !== true) {
      return {
        ok: false,
        response: privateAdminJson(
          { success: false, error: "Forbidden: admin only" },
          403
        ),
      };
    }

    return {
      ok: true,
      uid: claims.uid,
      email: typeof claims.email === "string" ? claims.email : null,
    };
  } catch (error) {
    const code = (error as { code?: string })?.code;
    if (
      code === "auth/id-token-revoked" ||
      code === "auth/user-disabled"
    ) {
      return {
        ok: false,
        response: privateAdminJson(
          { success: false, error: "Session revoked or user disabled" },
          401
        ),
      };
    }

    return {
      ok: false,
      response: privateAdminJson(
        { success: false, error: "Invalid or expired token" },
        401
      ),
    };
  }
}
