import React from "react";
import UserNavbar from "@/app/components/UserNavbar";
import UserFooter from "@/app/components/UserFooter";

export default function UserLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex flex-col bg-[#050505] text-white selection:bg-yellow-400 selection:text-black antialiased">
      <UserNavbar />
      <main className="flex-1 w-full">{children}</main>
      <UserFooter />
    </div>
  );
}
