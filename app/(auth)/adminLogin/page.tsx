"use client";

import { signInWithEmailAndPassword, signOut } from "firebase/auth";
import { auth } from "@/app/lib/firebase";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function AdminLoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);

  async function handleLogin(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMessage(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setErrorMessage("Please provide both email and password.");
      return;
    }

    setIsLoading(true);
    setStatusMessage("Verifying administrator access in database...");

    try {
      const cred = await signInWithEmailAndPassword(
        auth,
        trimmedEmail,
        password
      );
      const idToken = await cred.user.getIdToken(true);
      const response = await fetch("/api/adminLoginCheck", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          idToken,
        }),
      });

      const checkBody = (await response.json().catch(() => null)) as {
        message?: string;
      } | null;

      if (!response.ok) {
        await signOut(auth);
        throw new Error(checkBody?.message || "Authentication failed.");
      }

      setIsSuccess(true);
      setStatusMessage("Authorized! Redirecting to Admin Dashboard...");

      setTimeout(() => {
        router.push("/admin");
      }, 1200);
    } catch (err: unknown) {
      const error = err as Error;
      setErrorMessage(
        error.message || "Authentication failed. Please check your credentials."
      );
      setIsLoading(false);
      setStatusMessage("");
    }
  }

  return (
    <div className="relative flex flex-1 items-center justify-center px-4 py-12 sm:px-6 lg:px-8 bg-[#F7F5F0] text-black">
      <div className="w-full max-w-md space-y-8">
        {/* Brand Header */}
        <div className="flex flex-col items-center text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-black text-[#FAF9F6] shadow-editorial">
            <svg
              className="h-8 w-8 text-[#FAF9F6]"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"
              />
            </svg>
          </div>

          <div className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-black/20 bg-[#EFECE4] px-3 py-1 text-xs font-mono font-semibold tracking-wide text-black uppercase">
            <span className="h-1.5 w-1.5 rounded-full bg-black animate-pulse" />
            Admin Security Control
          </div>

          <h1 className="mt-3 font-bebas text-4xl sm:text-5xl tracking-wide uppercase text-black leading-none">
            Street 11 Store
          </h1>
          <p className="mt-1 text-sm text-black/65">
            Sign in with verified administrator credentials
          </p>
        </div>

        {/* Card Box */}
        <div className="rounded-2xl border border-black/15 bg-white p-8 shadow-editorial">
          {/* Error Banner */}
          {errorMessage && (
            <div
              className="mb-6 flex items-start gap-3 rounded-xl border border-red-300 bg-red-50 p-4 text-sm text-red-800"
              role="alert"
            >
              <svg
                className="mt-0.5 h-5 w-5 shrink-0 text-red-600"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
              <div className="flex-1 font-medium leading-relaxed">
                {errorMessage}
              </div>
            </div>
          )}

          {/* Success Banner */}
          {isSuccess && (
            <div
              className="mb-6 flex items-start gap-3 rounded-xl border border-emerald-300 bg-emerald-50 p-4 text-sm text-emerald-800"
              role="status"
            >
              <svg
                className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 animate-spin"
                fill="none"
                viewBox="0 0 24 24"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
                />
              </svg>
              <div className="flex-1 font-medium">{statusMessage}</div>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleLogin} className="space-y-5" noValidate>
            {/* Email Field */}
            <div>
              <label
                htmlFor="admin-email"
                className="block text-xs font-mono font-semibold uppercase tracking-wider text-black"
              >
                Admin Email
              </label>
              <div className="relative mt-2">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-black/45">
                  <svg
                    className="h-5 w-5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={1.8}
                      d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                    />
                  </svg>
                </div>
                <input
                  id="admin-email"
                  type="email"
                  name="email"
                  autoComplete="email"
                  required
                  disabled={isLoading || isSuccess}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@street11store.com"
                  className="w-full rounded-xl border border-black/20 bg-[#FAF9F6] py-3 pr-4 pl-11 text-sm text-black shadow-xs transition-all placeholder:text-black/40 focus:border-black focus:ring-2 focus:ring-black/15 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
                />
              </div>
            </div>

            {/* Password Field */}
            <div>
              <label
                htmlFor="admin-password"
                className="block text-xs font-mono font-semibold uppercase tracking-wider text-black"
              >
                Password
              </label>
              <div className="relative mt-2">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-black/45">
                  <svg
                    className="h-5 w-5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={1.8}
                      d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                    />
                  </svg>
                </div>
                <input
                  id="admin-password"
                  type={showPassword ? "text" : "password"}
                  name="password"
                  autoComplete="current-password"
                  required
                  disabled={isLoading || isSuccess}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full rounded-xl border border-black/20 bg-[#FAF9F6] py-3 pr-11 pl-11 text-sm text-black shadow-xs transition-all placeholder:text-black/40 focus:border-black focus:ring-2 focus:ring-black/15 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
                />
                <button
                  type="button"
                  tabIndex={-1}
                  disabled={isLoading || isSuccess}
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-black/45 hover:text-black focus:outline-none cursor-pointer"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? (
                    <svg
                      className="h-5 w-5"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={1.8}
                        d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18"
                      />
                    </svg>
                  ) : (
                    <svg
                      className="h-5 w-5"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={1.8}
                        d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                      />
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={1.8}
                        d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                      />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            {/* Verification Status Pill */}
            {isLoading && !isSuccess && (
              <div className="flex items-center justify-center gap-2 text-xs font-medium text-black">
                <svg
                  className="h-4 w-4 animate-spin text-black"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  />
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
                  />
                </svg>
                <span>{statusMessage}</span>
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isLoading || isSuccess}
              className="group relative flex w-full items-center justify-center gap-2 rounded-xl bg-[#FAF9F6] border-2 border-black py-3.5 px-4 text-sm font-bold text-black transition-all hover:bg-black hover:text-[#FAF9F6] focus:ring-2 focus:ring-black/25 focus:outline-none disabled:cursor-not-allowed disabled:opacity-70 cursor-pointer"
            >
              {isLoading ? (
                <span>Validating Admin Credentials...</span>
              ) : isSuccess ? (
                <span>Access Granted</span>
              ) : (
                <>
                  <span>Sign In to Admin Console</span>
                  <svg
                    className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M14 5l7 7m0 0l-7 7m7-7H3"
                    />
                  </svg>
                </>
              )}
            </button>
          </form>

          {/* Verification Protocol Notice */}
          <div className="mt-6 border-t border-black/10 pt-5 text-center">
            <div className="flex items-center justify-center gap-1.5 text-xs text-black/60">
              <svg
                className="h-3.5 w-3.5 text-black"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
                />
              </svg>
              <span>Protected Admin Portal</span>
            </div>
          </div>
        </div>

        {/* Back to store link */}
        <div className="text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-black/65 transition-colors hover:text-black"
          >
            <svg
              className="h-3.5 w-3.5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M10 19l-7-7m0 0l7-7m-7 7h18"
              />
            </svg>
            Return to Street 11 Store Front
          </Link>
        </div>
      </div>
    </div>
  );
}
