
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
      className={`
        flex items-center justify-center
        bg-black text-white
        ${fullScreen ? "min-h-screen w-full" : "w-full min-h-[300px]"}
      `}
    >
      <div className="flex flex-col items-center justify-center gap-5 px-4 text-center">

        {/* Animated Spinner */}
        <div className="relative flex items-center justify-center">
          <div className="h-14 w-14 sm:h-16 sm:w-16 rounded-full border-4 border-white/10 border-t-white animate-spin" />

          <div className="absolute h-2 w-2 rounded-full bg-white" />
        </div>

        {/* Loading Text */}
        <div className="space-y-2">
          <h2 className="text-base sm:text-lg font-semibold tracking-wide">
            {message}
          </h2>

          <p className="text-xs sm:text-sm text-gray-500">
            Please wait while we prepare everything for you.
          </p>
        </div>

        {/* Loading Dots */}
        <div className="flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-white animate-bounce [animation-delay:0ms]" />
          <span className="h-1.5 w-1.5 rounded-full bg-white animate-bounce [animation-delay:150ms]" />
          <span className="h-1.5 w-1.5 rounded-full bg-white animate-bounce [animation-delay:300ms]" />
        </div>

      </div>
    </div>
  );
}
