
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/app/lib/firebase";
import {
  signInWithEmailAndPassword,
  signOut,
} from "firebase/auth";

export async function POST(request: NextRequest) {
  try {
    const { email: rawEmail, password } = await request.json();

    const email = rawEmail?.trim().toLowerCase();

    // Validate inputs
    if (!email || !password) {
      return NextResponse.json(
        { success: false, message: "Please enter both email and password." },
        { status: 400 }
      );
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(email)) {
      return NextResponse.json(
        { success: false, message: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    // Authenticate using Firebase Client SDK
    const credential = await signInWithEmailAndPassword(
      auth,
      email,
      password
    );

    const user = credential.user;

    // Force refresh to get latest custom claims
    const idTokenResult = await user.getIdTokenResult(true);
    console.log("safaa id token result is",idTokenResult.claims)

    // Check admin custom claim
    if (idTokenResult.claims.admin !== true) {
      await signOut(auth);

      return NextResponse.json(
        {
          success: false,
          message: "Access denied: User does not have admin privileges.",
        },
        { status: 403 }
      );
    }

    // Return successful response
    return NextResponse.json({
      success: true,
      message: "Admin login successful",
      user: {
        uid: user.uid,
        email: user.email,
      },
      idToken: idTokenResult.token,
    });

  } catch (error: unknown) {
    const errorObj = error as { code?: string; message?: string };

    let message = "Authentication failed. Please try again.";
    let status = 401;

    switch (errorObj?.code) {
      case "auth/invalid-credential":
      case "auth/wrong-password":
      case "auth/user-not-found":
        message = "Invalid email or password.";
        break;

      case "auth/too-many-requests":
        message = "Too many failed login attempts. Please try again later.";
        status = 429;
        break;

      case "auth/user-disabled":
        message = "This account has been disabled.";
        break;

      default:
        message = errorObj?.message || message;
    }

    return NextResponse.json(
      { success: false, message },
      { status }
    );
  }
}

/**
 * Signs out the currently authenticated admin
 */
export async function logoutAdmin(): Promise<void> {
  await signOut(auth);
}
