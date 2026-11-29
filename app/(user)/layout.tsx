import React from "react";
import UserNavbar from "@/app/components/UserNavbar";
import UserFooter from "@/app/components/UserFooter";
import { Providers } from "@/app/(user)/providers";

export default function UserLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Providers>
      <div className="min-h-screen flex flex-col bg-[#F7F5F0] text-black selection:bg-black selection:text-[#F7F5F0] antialiased">
        <UserNavbar />
        <main className="flex-1 w-full">{children}</main>
        <UserFooter />
      </div>
    </Providers>
  );
}
