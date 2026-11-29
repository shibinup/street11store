import Link from "next/link";

export default function ProductNotFound() {
  return (
    <div className="min-h-[70vh] bg-[#F7F5F0] text-black flex items-center justify-center px-4 py-16">
      <div className="max-w-md w-full rounded-2xl bg-white border-2 border-black p-8 text-center space-y-4 shadow-editorial">
        <span className="inline-block px-3 py-1 rounded-full bg-[#EFECE4] border border-black/15 text-[11px] font-mono uppercase tracking-widest text-black">
          404 • Vault Item Missing
        </span>

        <h1 className="font-bebas text-4xl sm:text-5xl uppercase tracking-wide text-black leading-none">
          Kit Not Found
        </h1>

        <p className="text-sm text-black/70 leading-relaxed">
          This product may have been removed or the link is no longer active.
        </p>

        <Link
          href="/collection"
          className="inline-flex items-center justify-center w-full py-3.5 px-6 rounded-xl bg-black text-[#FAF9F6] hover:bg-neutral-800 font-bebas text-2xl uppercase tracking-wider transition-all"
        >
          Back to Collection
        </Link>
      </div>
    </div>
  );
}
