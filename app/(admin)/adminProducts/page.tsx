

"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { auth } from "@/app/lib/firebase";
import Loading from "@/app/components/loading";

export interface Product {
  id: string;
  name: string;
  price: number;
  category?: string;
  stock?: number;
  description?: string;
  imageUrl?: string;
  createdAt: string;
  updatedAt?: string;
}

export default function AdminProductsPage() {
  const router = useRouter();

  // Product states
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchLoading, setSearchLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Search states
  const [searchQuery, setSearchQuery] = useState("");
  const [activeSearch, setActiveSearch] = useState("");

  // Deleting state
  const [deletingId, setDeletingId] = useState<string | null>(null);

  /**
   * Fetch products with Firebase ID token authentication.
   */
  const fetchProducts = useCallback(
    async (search?: string) => {
      setError(null);

      const isSearching = Boolean(search?.trim());

      if (isSearching) {
        setSearchLoading(true);
      } else {
        setLoading(true);
      }

      try {
        // 1. Get authenticated Firebase user
        const user = auth.currentUser;

        if (!user) {
          router.replace("/adminLogin");
          return;
        }

        // 2. Get Firebase ID token
        const token = await user.getIdToken();

        // 3. Construct API URL
        const url = new URL(
          "/api/adminProducts",
          window.location.origin
        );

        url.searchParams.set("limit", "7");

        if (isSearching && search) {
          url.searchParams.set("search", search.trim());
        }

        // 4. Send authenticated API request
        const res = await fetch(url.toString(), {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
          cache: "no-store",
        });

        // 5. Handle authentication errors
        if (res.status === 401 || res.status === 403) {
          await signOut(auth);
          router.replace("/adminLogin");
          return;
        }

        if (!res.ok) {
          const errorData = await res.json().catch(() => null);

          throw new Error(
            errorData?.error || "Failed to fetch products"
          );
        }

        // 6. Update products state
        const data = await res.json();

        setProducts(data.products || []);

        setActiveSearch(
          isSearching && search ? search.trim() : ""
        );

      } catch (err) {
        console.error("Error loading products:", err);

        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong fetching products"
        );

      } finally {
        setLoading(false);
        setSearchLoading(false);
      }
    },
    [router]
  );

  /**
   * Authentication check
   */
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      if (!user) {
        setLoading(false);
        router.replace("/adminLogin");
        return;
      }

      fetchProducts();
    });

    return () => unsub();
  }, [router, fetchProducts]);

  /**
   * Handle search submission
   */
  const handleSearchSubmit = (
    e: React.FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();

    const query = searchQuery.trim();

    if (query) {
      fetchProducts(query);
    }
  };

  /**
   * Clear search and fetch latest products
   */
  const handleClearSearch = () => {
    if (!activeSearch && !searchQuery) return;

    setSearchQuery("");
    fetchProducts();
  };

  /**
   * Handle product deletion
   */
  const handleDeleteProduct = async (
    id: string,
    name: string
  ) => {
    if (
      !confirm(
        `Are you sure you want to delete "${name}"? This action cannot be undone.`
      )
    ) {
      return;
    }

    setDeletingId(id);

    try {
      // Get authenticated user
      const user = auth.currentUser;

      if (!user) {
        router.replace("/adminLogin");
        return;
      }

      // Get Firebase ID token
      const token = await user.getIdToken();

      const res = await fetch(
        `/api/products?id=${encodeURIComponent(id)}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (res.status === 401 || res.status === 403) {
        await signOut(auth);
        router.replace("/adminLogin");
        return;
      }

      if (!res.ok) {
        const errorData = await res.json().catch(() => null);

        throw new Error(
          errorData?.error || "Failed to delete product"
        );
      }

      // Success message
      setSuccessMessage(`Product "${name}" deleted.`);

      setTimeout(() => {
        setSuccessMessage(null);
      }, 3000);

      // Immediately remove deleted product from UI
      setProducts((prev) =>
        prev.filter((product) => product.id !== id)
      );

    } catch (err) {
      alert(
        err instanceof Error
          ? err.message
          : "Error deleting product"
      );

    } finally {
      setDeletingId(null);
    }
  };

  /**
   * Format date
   */
  const formatDate = (isoString: string) => {
    try {
      const d = new Date(isoString);

      if (Number.isNaN(d.getTime())) {
        return "Recent";
      }

      return d.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      });
    } catch {
      return "Recent";
    }
  };

  /**
   * Format price
   */
  const formatPrice = (price: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
    }).format(price);
  };


  if (loading && products.length === 0) {
    return <Loading message="Loading latest products..." />;
  }

  return (
    <main className="relative min-h-screen overflow-x-hidden bg-[#090909] text-white">
      {/* Background yellow glow decoration */}
      <div className="pointer-events-none absolute -top-40 left-1/2 h-96 w-96 -translate-x-1/2 rounded-full bg-yellow-400/[0.07] blur-[140px]" />
      <div className="pointer-events-none absolute top-1/3 -right-20 h-80 w-80 rounded-full bg-yellow-400/[0.03] blur-[120px]" />

      <div className="relative mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-10 lg:px-8">
        {/* ========================================================= */}
        {/* TOP HEADER & ACTION BUTTONS */}
        {/* ========================================================= */}
        <header className="mb-8 flex flex-col gap-6 border-b border-white/10 pb-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="mb-2 flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-yellow-400 shadow-[0_0_12px_#facc15]" />
              <span className="text-xs font-semibold uppercase tracking-[0.2em] text-yellow-400">
                Street11Store Inventory
              </span>
            </div>

            <h1 className="text-3xl font-black tracking-tight sm:text-4xl">
              Products <span className="text-yellow-400">Catalogue.</span>
            </h1>

            <p className="mt-1 text-sm text-neutral-400">
              Showing the 10 latest products or search across the database.
            </p>
          </div>

          {/* ACTION BUTTONS (Add Product, Back to Dashboard) */}
          <div className="flex flex-wrap items-center gap-3">
            {/* Back to Dashboard Button */}
            <Link
              href="/admin"
              className="flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2.5 text-sm font-semibold text-neutral-300 transition duration-200 hover:border-yellow-400/40 hover:bg-yellow-400/10 hover:text-yellow-400"
            >
              <svg
                className="h-4 w-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M10 19l-7-7m0 0l7-7m-7 7h18"
                />
              </svg>
              <span>Back to Dashboard</span>
            </Link>

            {/* Add Product Button */}
            <button
              onClick={()=>router.push("/adminAddProduct")}
              className="flex items-center justify-center gap-2 rounded-xl bg-yellow-400 px-5 py-2.5 text-sm font-bold text-black shadow-[0_0_20px_rgba(250,204,21,0.25)] transition duration-200 hover:bg-yellow-300 hover:shadow-[0_0_25px_rgba(250,204,21,0.4)]"
            >
              <svg
                className="h-4 w-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
              </svg>
              <span>Add Product</span>
            </button>
          </div>
        </header>

        {/* ========================================================= */}
        {/* NOTIFICATIONS (Success / Error) */}
        {/* ========================================================= */}
        {successMessage && (
          <div className="mb-6 flex items-center justify-between rounded-xl border border-yellow-400/40 bg-yellow-400/10 px-4 py-3 text-sm text-yellow-300 backdrop-blur-sm animate-fade-in">
            <div className="flex items-center gap-2">
              <svg className="h-5 w-5 text-yellow-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
              <span>{successMessage}</span>
            </div>
            <button
              onClick={() => setSuccessMessage(null)}
              className="text-yellow-400/70 hover:text-yellow-400"
            >
              ✕
            </button>
          </div>
        )}

        {error && (
          <div className="mb-6 flex items-center justify-between rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300 backdrop-blur-sm">
            <div className="flex items-center gap-2">
              <span className="font-bold text-red-400">!</span>
              <span>{error}</span>
            </div>
            <button
              onClick={() => fetchProducts()}
              className="rounded-lg bg-red-500/20 px-3 py-1 text-xs font-semibold text-red-300 hover:bg-red-500/30"
            >
              Retry
            </button>
          </div>
        )}

        {/* ========================================================= */}
        {/* SEARCH BAR (Click-to-Search, not immediate on typing) */}
        {/* ========================================================= */}
        <section className="mb-8 rounded-2xl border border-yellow-400/20 bg-gradient-to-b from-[#141414] to-[#0d0d0d] p-4 sm:p-6 shadow-xl">
          <form onSubmit={handleSearchSubmit} className="flex flex-col gap-3 sm:flex-row sm:items-center">
            {/* Search Input */}
            <div className="relative flex-1">
              <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-neutral-500">
                <svg
                  className="h-4 w-4"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                  />
                </svg>
              </div>

              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search products by name "
                className="w-full rounded-xl border border-white/10 bg-black/50 py-3 pl-10 pr-10 text-sm text-white placeholder-neutral-500 outline-none transition duration-200 focus:border-yellow-400 focus:ring-1 focus:ring-yellow-400"
              />

              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute inset-y-0 right-0 flex items-center pr-3 text-neutral-400 hover:text-white"
                  title="Clear input"
                >
                  ✕
                </button>
              )}
            </div>

            {/* Buttons: Search + Refresh */}
            <div className="flex items-center gap-2">
              <button
                type="submit"
                disabled={searchLoading}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-yellow-400 px-6 py-3 text-sm font-bold text-black transition duration-200 hover:bg-yellow-300 disabled:opacity-50 sm:flex-initial"
              >
                {searchLoading ? (
                  <>
                    <svg
                      className="h-4 w-4 animate-spin"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
                      />
                    </svg>
                    <span>Searching...</span>
                  </>
                ) : (
                  <>
                    <svg
                      className="h-4 w-4"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                      />
                    </svg>
                    <span>Search</span>
                  </>
                )}
              </button>

              {activeSearch && (
                <button
                  type="button"
                  onClick={handleClearSearch}
                  className="rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm font-medium text-neutral-300 transition hover:border-white/30 hover:bg-white/10"
                >
                  Show 10 Latest
                </button>
              )}

              <button
                type="button"
                onClick={() => fetchProducts(activeSearch || undefined)}
                disabled={loading || searchLoading}
                title="Refresh product list"
                className="rounded-xl border border-white/10 bg-white/[0.04] p-3 text-neutral-400 transition hover:border-yellow-400/40 hover:bg-yellow-400/10 hover:text-yellow-400"
              >
                <svg
                  className={`h-4 w-4 ${loading ? "animate-spin" : ""}`}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M20 7v5h-5M4 17v-5h5m-4-5a8 8 0 0113-2l2 2M4 17l2 2a8 8 0 0013-2"
                  />
                </svg>
              </button>
            </div>
          </form>

          {/* Search Info Badge */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/5 pt-3 text-xs text-neutral-400">
            {activeSearch ? (
              <div className="flex items-center gap-2">
                <span className="inline-block h-1.5 w-1.5 rounded-full bg-yellow-400" />
                <span>
                  Search results for: <strong className="text-yellow-400">&ldquo;{activeSearch}&rdquo;</strong>
                </span>
                <span className="rounded-md bg-yellow-400/10 px-2 py-0.5 font-medium text-yellow-400 border border-yellow-400/20">
                  {products.length} found
                </span>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <span className="inline-block h-1.5 w-1.5 rounded-full bg-yellow-400" />
                <span>Showing <strong>10 latest added products</strong> from database collection</span>
              </div>
            )}

            <span className="text-neutral-500">
              Click &ldquo;Search&rdquo; to query database for similar product names
            </span>
          </div>
        </section>

        {/* ========================================================= */}
        {/* PRODUCT LIST (Desktop Table + Mobile Cards) */}
        {/* ========================================================= */}
        <section className="rounded-2xl border border-white/10 bg-[#111111] overflow-hidden shadow-2xl">
          {products.length === 0 ? (
            /* Empty State */
            <div className="flex flex-col items-center justify-center p-12 text-center">
              <div className="mb-4 rounded-full bg-yellow-400/10 p-5 text-yellow-400 border border-yellow-400/20">
                <svg
                  className="h-10 w-10"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"
                  />
                </svg>
              </div>

              <h3 className="text-lg font-bold text-white">
                {activeSearch ? `No products matching "${activeSearch}"` : "No products found"}
              </h3>

              <p className="mt-1 max-w-sm text-sm text-neutral-400">
                {activeSearch
                  ? "Try searching with a different term, check for typos, or return to the latest products."
                  : "Your products collection is currently empty. Add your first product to get started."}
              </p>

              <div className="mt-6 flex flex-wrap gap-3">
                {activeSearch ? (
                  <button
                    onClick={handleClearSearch}
                    className="rounded-xl border border-yellow-400/30 bg-yellow-400/10 px-4 py-2 text-sm font-semibold text-yellow-400 hover:bg-yellow-400/20"
                  >
                    View 10 Latest Products
                  </button>
                ) : (
                  <button
                    onClick={() => router.push("/adminAddProduct")}
                    className="rounded-xl bg-yellow-400 px-5 py-2 text-sm font-bold text-black hover:bg-yellow-300"
                  >
                    Add Product Now
                  </button>
                )}
              </div>
            </div>
          ) : (
            <>
              {/* DESKTOP TABLE VIEW (Visible on md and up) */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-white/10 bg-black/40 text-xs font-semibold uppercase tracking-wider text-neutral-400">
                    <tr>
                      <th className="py-4 pl-6 pr-3">Product</th>
                      <th className="px-4 py-4">Price</th>
                      <th className="px-4 py-4">Added Date</th>
                      <th className="py-4 pl-3 pr-6 text-right">Actions</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-white/5">
                    {products.map((product) => {
                      const inStock = (product.stock ?? 0) > 0;

                      return (
                        <tr
                          key={product.id}
                          className="group transition duration-150 hover:bg-white/[0.02]"
                        >
                          {/* Product Image & Name */}
                          <td className="py-4 pl-6 pr-3">
                            <div className="flex items-center gap-3.5">
                              {/* Thumbnail */}
                              <div className="h-12 w-12 flex-shrink-0 overflow-hidden rounded-xl border border-white/10 bg-[#1a1a1a] flex items-center justify-center">
                                {product.imageUrl ? (
                                  <img
                                    src={product.imageUrl}
                                    alt={product.name}
                                    className="h-full w-full object-cover"
                                    onError={(e) => {
                                      // Fallback on broken image
                                      (e.target as HTMLElement).style.display = "none";
                                    }}
                                  />
                                ) : (
                                  <svg
                                    className="h-5 w-5 text-neutral-600"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="1.5"
                                    viewBox="0 0 24 24"
                                  >
                                    <path
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                      d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                                    />
                                  </svg>
                                )}
                              </div>

                              <div className="max-w-xs">
                                <h4 className="font-semibold text-white group-hover:text-yellow-400 transition truncate">
                                  {product.name}
                                </h4>
                                {product.description && (
                                  <p className="line-clamp-1 text-xs text-neutral-400">
                                    {product.description}
                                  </p>
                                )}
                                <span className="text-[10px] text-neutral-500 font-mono">
                                  ID: {product.id.slice(0, 8)}...
                                </span>
                              </div>
                            </div>
                          </td>

                          {/* Category */}

                          {/* Price */}
                          <td className="px-4 py-4 whitespace-nowrap">
                            <span className="font-bold text-yellow-400 text-base">
                              {formatPrice(product.price)}
                            </span>
                          </td>

 

                          {/* Added Date */}
                          <td className="px-4 py-4 whitespace-nowrap text-xs text-neutral-400">
                            {formatDate(product.createdAt)}
                          </td>

                          {/* Actions */}
                          <td className="py-4 pl-3 pr-6 text-right whitespace-nowrap">
                            <button
                              onClick={() => handleDeleteProduct(product.id, product.name)}
                              disabled={deletingId === product.id}
                              className="rounded-lg border border-red-500/20 bg-red-500/10 p-2 text-red-400 transition hover:border-red-500/50 hover:bg-red-500/20 disabled:opacity-50"
                              title="Delete product"
                            >
                              {deletingId === product.id ? (
                                <svg
                                  className="h-4 w-4 animate-spin"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="2"
                                  viewBox="0 0 24 24"
                                >
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
                                  />
                                </svg>
                              ) : (
                                <svg
                                  className="h-4 w-4"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="2"
                                  viewBox="0 0 24 24"
                                >
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                                  />
                                </svg>
                              )}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* MOBILE CARDS VIEW (Visible on screen < md) */}
              <div className="grid grid-cols-1 divide-y divide-white/10 md:hidden">
                {products.map((product) => {
                  const inStock = (product.stock ?? 0) > 0;

                  return (
                    <article key={product.id} className="p-4 sm:p-5 flex flex-col gap-3">
                      <div className="flex items-start gap-3">
                        {/* Thumbnail */}
                        <div className="h-16 w-16 flex-shrink-0 overflow-hidden rounded-xl border border-white/10 bg-[#1a1a1a] flex items-center justify-center">
                          {product.imageUrl ? (
                            <img
                              src={product.imageUrl}
                              alt={product.name}
                              className="h-full w-full object-cover"
                              onError={(e) => {
                                (e.target as HTMLElement).style.display = "none";
                              }}
                            />
                          ) : (
                            <svg
                              className="h-6 w-6 text-neutral-600"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="1.5"
                              viewBox="0 0 24 24"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                              />
                            </svg>
                          )}
                        </div>

                        {/* Title & Category */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] text-neutral-500 font-mono">
                              {formatDate(product.createdAt)}
                            </span>
                          </div>

                          <h4 className="mt-1 font-bold text-white text-base truncate">
                            {product.name}
                          </h4>

                          {product.description && (
                            <p className="mt-0.5 text-xs text-neutral-400 line-clamp-1">
                              {product.description}
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Price, Stock and Actions row */}
                      <div className="flex items-center justify-between border-t border-white/5 pt-3">
                        <div className="flex items-baseline gap-2">
                          <span className="text-lg font-black text-yellow-400">
                            {formatPrice(product.price)}
                          </span>

     
                        </div>

                        <button
                          onClick={() => handleDeleteProduct(product.id, product.name)}
                          disabled={deletingId === product.id}
                          className="flex items-center gap-1 rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-1.5 text-xs font-semibold text-red-400 transition hover:bg-red-500/20"
                        >
                          <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                          <span>Delete</span>
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </>
          )}
        </section>

        {/* Footer info */}
        <footer className="mt-8 text-center text-xs text-neutral-500">
          Street11Store Admin Management 
        </footer>
      </div>
    </main>
  );
}
