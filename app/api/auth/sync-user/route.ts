import { NextRequest, NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { adminAuth, adminDb } from "@/app/lib/firebaseAdmin";

/**
 * POST /api/auth/sync-user
 * Verifies the Firebase ID token from the Authorization Bearer header.
 * If this is a new user (no document yet in Firestore `users` collection),
 * creates `users/{uid}` with their email stored as a text (string) field.
 */
export async function POST(req: NextRequest) {
  try {
    const authHeader = req.headers.get("authorization") ?? "";
    const token = authHeader.startsWith("Bearer ")
      ? authHeader.slice(7).trim()
      : "";

    if (!token) {
      return NextResponse.json(
        { success: false, error: "Missing authorization token." },
        { status: 401 }
      );
    }

    let decodedToken;
    try {
      decodedToken = await adminAuth.verifyIdToken(token);
    } catch {
      return NextResponse.json(
        { success: false, error: "Invalid or expired authentication token." },
        { status: 401 }
      );
    }

    const uid = decodedToken.uid;
    const email = typeof decodedToken.email === "string" ? decodedToken.email.trim() : "";

    if (!email) {
      return NextResponse.json(
        { success: false, error: "Authenticated account does not have an email address." },
        { status: 400 }
      );
    }

    const userRef = adminDb.collection("users").doc(uid);

    const { isNewUser } = await adminDb.runTransaction(async (tx) => {
      const snap = await tx.get(userRef);
      if (!snap.exists) {
        tx.set(userRef, {
          email,
          uid,
          provider: decodedToken.firebase?.sign_in_provider ?? "google.com",
          createdAt: FieldValue.serverTimestamp(),
          lastLoginAt: FieldValue.serverTimestamp(),
        });
        return { isNewUser: true };
      }

      const existingData = snap.data();
      const updates: Record<string, unknown> = {
        lastLoginAt: FieldValue.serverTimestamp(),
      };

      if (typeof existingData?.email !== "string" || !existingData.email) {
        updates.email = email;
      }

      tx.update(userRef, updates);
      return { isNewUser: false };
    });

    return NextResponse.json(
      {
        success: true,
        isNewUser,
        user: {
          uid,
          email,
        },
      },
      { status: isNewUser ? 201 : 200 }
    );
  } catch (error) {
    console.error("SYNC_USER_ERROR:", error);
    return NextResponse.json(
      { success: false, error: "Failed to sync user account." },
      { status: 500 }
    );
  }
}
