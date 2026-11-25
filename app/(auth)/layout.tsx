export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex flex-col justify-center bg-[#F7F5F0] text-black selection:bg-black selection:text-[#F7F5F0] transition-colors antialiased">
      {children}
    </div>
  );
}
