
import { NextRequest, NextResponse } from "next/server";
import { adminAuth } from "@/app/lib/firebaseAdmin";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json().catch(() => null)) as {
      idToken?: unknown;
      idTokenResult?: { token?: unknown };
    } | null;

    const authHeader = request.headers.get("authorization") ?? "";
    const bearerToken = authHeader.startsWith("Bearer ")
      ? authHeader.slice(7).trim()
      : "";
    const bodyToken =
      typeof body?.idToken === "string"
        ? body.idToken.trim()
        : typeof body?.idTokenResult?.token === "string"
          ? body.idTokenResult.token.trim()
          : "";

    const token = bearerToken || bodyToken;

    if (!token) {
      return NextResponse.json(
        {
          success: false,
          message: "Missing authentication token.",
        },
        { status: 401 }
      );
    }

    const decoded = await adminAuth.verifyIdToken(token, true);

    if (decoded.admin !== true) {
      return NextResponse.json(
        {
          success: false,
          message: "Access denied: User does not have admin privileges.",
        },
        { status: 403 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        message: "Admin login successful",
        uid: decoded.uid,
      },
      {
        headers: {
          "Cache-Control": "private, no-store, max-age=0",
        },
      }
    );
  } catch (error: unknown) {
    const errorObj = error as { code?: string; message?: string };

    let message = "Authentication failed. Please try again.";
    let status = 401;

    switch (errorObj?.code) {
      case "auth/id-token-revoked":
      case "auth/user-disabled":
        message = "This admin session has been revoked or disabled.";
        break;
      case "auth/id-token-expired":
        message = "Authentication token expired. Please sign in again.";
        break;
      case "auth/too-many-requests":
        message = "Too many failed login attempts. Please try again later.";
        status = 429;
        break;
      default:
        message = errorObj?.message || message;
    }

    return NextResponse.json({ success: false, message }, { status });
  }
}
