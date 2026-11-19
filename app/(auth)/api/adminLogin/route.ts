import { auth } from '@/app/lib/firebase';
import {
  signInWithEmailAndPassword,
  signOut,
  type UserCredential,
} from "firebase/auth";

export interface AdminLoginResult {
  success: boolean;
  user: UserCredential["user"];
}

/**
 * Authenticates an admin directly via Firebase Auth.
 */
export async function adminLoginWithCredentials(
  rawEmail: string,
  rawPassword: string
): Promise<AdminLoginResult> {
  const email = rawEmail.trim().toLowerCase();
  const password = rawPassword;

  if (!email || !password) {
    throw new Error("Please enter both email and password.");
  }

  // Basic format check
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    throw new Error("Please enter a valid email address.");
  }

  try {
    const credential = await signInWithEmailAndPassword(auth, email, password);
      const user = credential.user;

    // 2. Immediately fetch the token result (pass 'true' to force a fresh token)
    const idTokenResult = await user.getIdTokenResult(true);

     if (idTokenResult.claims.admin !== true) {
    // Sign out the user so they don't stay logged in on the client
    await signOut(auth);
    throw new Error("Access denied: User does not have admin privileges.");
  }

    console.log("heyyyyy safaaaaaaa    Custom Claims:", idTokenResult.claims);
    return {
      success: true,
      user: credential.user,
    };
  } catch (authError: unknown) {
  
    const errorObj = authError as { code?: string; message?: string };

    switch (errorObj?.code) {
      case "auth/invalid-credential":
      case "auth/wrong-password":
        throw new Error("Invalid email or password. Please check your credentials.");
      case "auth/too-many-requests":
        throw new Error(
          "Too many failed login attempts. For security, please wait a few moments before trying again."
        );
      case "auth/user-disabled":
        throw new Error("This account has been disabled by an administrator.");
      default:
        throw new Error(
          errorObj?.message || "Authentication failed. Please try again."
        );
    }
  }
}

/**
 * Signs out the currently authenticated admin
 */
export async function logoutAdmin(): Promise<void> {
  await signOut(auth);
}
