export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex flex-col bg-[#F7F5F0] text-black selection:bg-black selection:text-[#F7F5F0] antialiased">
      {children}
    </div>
  );
}
