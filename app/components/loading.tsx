"use client";

import React from "react";

interface LoadingProps {
  message?: string;
  fullScreen?: boolean;
}

export default function Loading({
  message = "Loading, please wait...",
  fullScreen = true,
}: LoadingProps) {
  return (
    <div
      className={`flex items-center justify-center bg-[#F7F5F0] text-black ${
        fullScreen ? "min-h-screen w-full" : "w-full min-h-[300px]"
      }`}
    >
      <div className="flex flex-col items-center justify-center gap-5 px-4 text-center">
        {/* Animated Spinner */}
        <div className="relative flex items-center justify-center">
          <div className="h-14 w-14 sm:h-16 sm:w-16 rounded-full border-4 border-black/15 border-t-black animate-spin" />
          <div className="absolute h-2 w-2 rounded-full bg-black" />
        </div>

        {/* Loading Text */}
        <div className="space-y-1.5">
          <h2 className="font-bebas text-2xl sm:text-3xl tracking-wide uppercase text-black">
            {message}
          </h2>

          <p className="text-xs sm:text-sm text-black/65 font-mono">
            Please wait while we prepare everything for you.
          </p>
        </div>

        {/* Loading Dots */}
        <div className="flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-black animate-bounce [animation-delay:0ms]" />
          <span className="h-1.5 w-1.5 rounded-full bg-black animate-bounce [animation-delay:150ms]" />
          <span className="h-1.5 w-1.5 rounded-full bg-black animate-bounce [animation-delay:300ms]" />
        </div>
      </div>
    </div>
  );
}
