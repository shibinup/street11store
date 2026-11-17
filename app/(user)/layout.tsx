export default function UserLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex flex-col">
       <body className="min-h-full flex flex-col">{children}</body>
      
    </div>
  );
}
