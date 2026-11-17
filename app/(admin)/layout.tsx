export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex">
       <body className="min-h-full flex flex-col">{children}</body>
    </div>
  );
}
