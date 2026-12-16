"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { auth } from "@/app/lib/firebase";
import Loading from "@/app/components/loading";
import {
  formatCustomizationMethod,
  formatProductSection,
  type ProductSection,
} from "@/app/types/shop";

export interface Product {
  id: string;
  name: string;
  price: number;
  category?: string;
  section?: ProductSection;
  customizationMethod?: string;
  sleeveVariant?: string;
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
        const user = auth.currentUser;

        if (!user) {
          router.replace("/adminLogin");
          return;
        }

        const token = await user.getIdToken();

        const url = new URL("/api/adminProducts", window.location.origin);
        url.searchParams.set("limit", isSearching ? "7" : "7");

        if (isSearching && search) {
          url.searchParams.set("search", search.trim());
        }

        const res = await fetch(url.toString(), {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
          cache: "no-store",
        });

        if (res.status === 401 || res.status === 403) {
          await signOut(auth);
          router.replace("/adminLogin");
          return;
        }

        if (!res.ok) {
          const errorData = await res.json().catch(() => null);
          throw new Error(errorData?.error || "Failed to fetch products");
        }

        const data = await res.json();

        setProducts(data.products || []);
        setActiveSearch(isSearching && search ? search.trim() : "");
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
  const handleSearchSubmit = (e: React.FormEvent<HTMLFormElement>) => {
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
  const handleDeleteProduct = async (id: string, name: string) => {
    if (
      !confirm(
        `Are you sure you want to delete "${name}"? This action cannot be undone.`
      )
    ) {
      return;
    }

    setDeletingId(id);

    try {
      const user = auth.currentUser;

      if (!user) {
        router.replace("/adminLogin");
        return;
      }

      const token = await user.getIdToken();

      const res = await fetch(
        `/api/adminProducts?id=${encodeURIComponent(id)}`,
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
        throw new Error(errorData?.error || "Failed to delete product");
      }

      setSuccessMessage(`Product "${name}" deleted.`);

      setTimeout(() => {
        setSuccessMessage(null);
      }, 3000);

      setProducts((prev) => prev.filter((product) => product.id !== id));
    } catch (err) {
      alert(err instanceof Error ? err.message : "Error deleting product");
    } finally {
      setDeletingId(null);
    }
  };

  const formatDate = (isoString: string) => {
    try {
      const d = new Date(isoString);
      if (Number.isNaN(d.getTime())) return "Recent";
      return d.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      });
    } catch {
      return "Recent";
    }
  };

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
    <main className="relative min-h-screen overflow-x-hidden bg-[#F7F5F0] text-black">
      <div className="relative mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-10 lg:px-8">
        {/* TOP HEADER & ACTION BUTTONS */}
        <header className="mb-8 flex flex-col gap-6 border-b border-black/15 pb-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="mb-2 flex items-center gap-2.5">
              <Image
                src="/logo2.png"
                alt="Street 11 Store"
                width={80}
                height={40}
                className="h-6 w-auto object-contain"
              />
              <span className="h-2 w-2 rounded-full bg-black" />
              <span className="text-xs font-mono font-semibold uppercase tracking-[0.2em] text-black/70">
                Street11Store Inventory
              </span>
            </div>

            <h1 className="font-bebas text-4xl sm:text-5xl tracking-wide uppercase text-black leading-none">
              Products Catalogue.
            </h1>

            <p className="mt-1 text-sm text-black/65">
              Showing the latest products or search across the database.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/admin"
              className="flex items-center justify-center gap-2 rounded-xl border border-black/20 bg-white px-4 py-2.5 text-sm font-semibold text-black transition duration-200 hover:border-black hover:bg-[#EFECE4]"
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

            <button
              onClick={() => router.push("/adminAddProduct")}
              className="flex items-center justify-center gap-2 rounded-xl bg-[#FAF9F6] border-2 border-black px-5 py-2.5 text-sm font-bold text-black transition duration-200 hover:bg-black hover:text-[#FAF9F6] cursor-pointer"
            >
              <svg
                className="h-4 w-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 4v16m8-8H4"
                />
              </svg>
              <span>Add Product</span>
            </button>
          </div>
        </header>

        {/* NOTIFICATIONS */}
        {successMessage && (
          <div className="mb-6 flex items-center justify-between rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            <div className="flex items-center gap-2">
              <svg
                className="h-5 w-5 text-emerald-700"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M5 13l4 4L19 7"
                />
              </svg>
              <span>{successMessage}</span>
            </div>
            <button
              onClick={() => setSuccessMessage(null)}
              className="text-emerald-700 hover:text-emerald-900 cursor-pointer"
            >
              ✕
            </button>
          </div>
        )}

        {error && (
          <div className="mb-6 flex items-center justify-between rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700">
            <div className="flex items-center gap-2">
              <span className="font-bold">!</span>
              <span>{error}</span>
            </div>
            <button
              onClick={() => fetchProducts()}
              className="rounded-lg bg-red-100 px-3 py-1 text-xs font-semibold text-red-800 hover:bg-red-200 cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        {/* SEARCH BAR */}
        <section className="mb-8 rounded-2xl border border-black/15 bg-white p-4 sm:p-6 shadow-editorial">
          <form
            onSubmit={handleSearchSubmit}
            className="flex flex-col gap-3 sm:flex-row sm:items-center"
          >
            <div className="relative flex-1">
              <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-black/45">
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
                placeholder="Search products by name"
                className="w-full rounded-xl border border-black/20 bg-[#FAF9F6] py-3 pl-10 pr-10 text-sm text-black placeholder:text-black/45 outline-none transition duration-200 focus:border-black focus:ring-1 focus:ring-black"
              />

              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute inset-y-0 right-0 flex items-center pr-3 text-black/50 hover:text-black cursor-pointer"
                  title="Clear input"
                >
                  ✕
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="submit"
                disabled={searchLoading}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#FAF9F6] border-2 border-black px-6 py-3 text-sm font-bold text-black transition duration-200 hover:bg-black hover:text-[#FAF9F6] disabled:opacity-50 sm:flex-initial cursor-pointer"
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
                  className="rounded-xl border border-black/20 bg-[#EFECE4] px-4 py-3 text-sm font-medium text-black transition hover:border-black cursor-pointer"
                >
                  Show Latest
                </button>
              )}

              <button
                type="button"
                onClick={() => fetchProducts(activeSearch || undefined)}
                disabled={loading || searchLoading}
                title="Refresh product list"
                className="rounded-xl border border-black/20 bg-[#FAF9F6] p-3 text-black transition hover:border-black hover:bg-[#EFECE4] cursor-pointer"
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
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-black/10 pt-3 text-xs text-black/65">
            {activeSearch ? (
              <div className="flex items-center gap-2">
                <span className="inline-block h-1.5 w-1.5 rounded-full bg-black" />
                <span>
                  Search results for:{" "}
                  <strong className="text-black">
                    &ldquo;{activeSearch}&rdquo;
                  </strong>
                </span>
                <span className="rounded-md bg-[#EFECE4] px-2 py-0.5 font-medium text-black border border-black/15">
                  {products.length} found
                </span>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <span className="inline-block h-1.5 w-1.5 rounded-full bg-black" />
                <span>
                  Showing <strong>latest added products</strong> from database
                  collection
                </span>
              </div>
            )}

            <span className="text-black/55">
              Click &ldquo;Search&rdquo; to query database for similar product
              names
            </span>
          </div>
        </section>

        {/* PRODUCT LIST */}
        <section className="rounded-2xl border border-black/15 bg-white overflow-hidden shadow-editorial">
          {products.length === 0 ? (
            <div className="flex flex-col items-center justify-center p-12 text-center">
              <div className="mb-4 rounded-full bg-[#EFECE4] p-5 text-black border border-black/15">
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

              <h3 className="font-bebas text-2xl uppercase tracking-wide text-black">
                {activeSearch
                  ? `No products matching "${activeSearch}"`
                  : "No products found"}
              </h3>

              <p className="mt-1 max-w-sm text-sm text-black/65">
                {activeSearch
                  ? "Try searching with a different term, check for typos, or return to the latest products."
                  : "Your products collection is currently empty. Add your first product to get started."}
              </p>

              <div className="mt-6 flex flex-wrap gap-3">
                {activeSearch ? (
                  <button
                    onClick={handleClearSearch}
                    className="rounded-xl border border-black bg-[#EFECE4] px-4 py-2 text-sm font-semibold text-black hover:bg-black hover:text-[#FAF9F6] cursor-pointer"
                  >
                    View Latest Products
                  </button>
                ) : (
                  <button
                    onClick={() => router.push("/adminAddProduct")}
                    className="rounded-xl bg-[#FAF9F6] border-2 border-black px-5 py-2 text-sm font-bold text-black hover:bg-black hover:text-[#FAF9F6] cursor-pointer"
                  >
                    Add Product Now
                  </button>
                )}
              </div>
            </div>
          ) : (
            <>
              {/* DESKTOP TABLE VIEW */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-black/10 bg-[#EFECE4] text-xs font-mono font-semibold uppercase tracking-wider text-black/75">
                    <tr>
                      <th className="py-4 pl-6 pr-3">Product</th>
                      <th className="px-4 py-4">Price</th>
                      <th className="px-4 py-4">Added Date</th>
                      <th className="py-4 pl-3 pr-6 text-right">Actions</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-black/10">
                    {products.map((product) => (
                      <tr
                        key={product.id}
                        onClick={() =>
                          router.push(`/adminProducts/${product.id}`)
                        }
                        className="group cursor-pointer transition duration-150 hover:bg-[#FAF9F6]"
                      >
                        {/* Product Image & Name */}
                        <td className="py-4 pl-6 pr-3">
                          <div className="flex items-center gap-3.5">
                            <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center overflow-hidden rounded-xl border border-black/15 bg-[#EFECE4]">
                              {product.imageUrl ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={product.imageUrl}
                                  alt={product.name}
                                  className="h-full w-full object-cover"
                                  onError={(e) => {
                                    (
                                      e.target as HTMLImageElement
                                    ).style.display = "none";
                                  }}
                                />
                              ) : (
                                <svg
                                  className="h-5 w-5 text-black/40"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="1.5"
                                  viewBox="0 0 24 24"
                                >
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16"
                                  />
                                </svg>
                              )}
                            </div>

                            <div className="max-w-xs">
                              <div className="flex flex-wrap items-center gap-1.5 mb-1">
                                <span className="rounded bg-[#EFECE4] border border-black/15 px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase text-black">
                                  {formatProductSection(product.section)}
                                </span>
                                {product.customizationMethod && (
                                  <span className="rounded bg-white border border-black/15 px-1.5 py-0.5 font-mono text-[10px] uppercase text-black/75">
                                    {formatCustomizationMethod(
                                      product.customizationMethod
                                    )}
                                  </span>
                                )}
                              </div>

                              <h4 className="font-semibold text-black transition group-hover:underline">
                                {product.name}
                              </h4>

                              {product.description && (
                                <p className="line-clamp-1 text-xs text-black/65">
                                  {product.description}
                                </p>
                              )}

                              <span className="font-mono text-[10px] text-black/50">
                                ID: {product.id.slice(0, 8)}...
                              </span>
                            </div>
                          </div>
                        </td>

                        {/* Price */}
                        <td className="whitespace-nowrap px-4 py-4">
                          <span className="text-base font-bold text-black font-mono">
                            {formatPrice(product.price)}
                          </span>
                        </td>

                        {/* Added Date */}
                        <td className="whitespace-nowrap px-4 py-4 text-xs text-black/65">
                          {formatDate(product.createdAt)}
                        </td>

                        {/* Actions */}
                        <td
                          className="whitespace-nowrap py-4 pl-3 pr-6 text-right"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            onClick={() =>
                              handleDeleteProduct(product.id, product.name)
                            }
                            disabled={deletingId === product.id}
                            className="rounded-lg border border-red-300 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 transition hover:border-red-500 hover:bg-red-100 disabled:opacity-50 cursor-pointer"
                            title="Delete product"
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* MOBILE CARDS VIEW */}
              <div className="grid grid-cols-1 divide-y divide-black/10 md:hidden">
                {products.map((product) => (
                  <article
                    key={product.id}
                    onClick={() => router.push(`/adminProducts/${product.id}`)}
                    className="p-4 sm:p-5 flex flex-col gap-3 cursor-pointer hover:bg-[#FAF9F6]"
                  >
                    <div className="flex items-start gap-3">
                      <div className="h-16 w-16 flex-shrink-0 overflow-hidden rounded-xl border border-black/15 bg-[#EFECE4] flex items-center justify-center">
                        {product.imageUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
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
                            className="h-6 w-6 text-black/40"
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

                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="rounded bg-[#EFECE4] border border-black/15 px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase text-black">
                            {formatProductSection(product.section)}
                          </span>
                          {product.customizationMethod && (
                            <span className="rounded bg-white border border-black/15 px-1.5 py-0.5 font-mono text-[10px] uppercase text-black/75">
                              {formatCustomizationMethod(
                                product.customizationMethod
                              )}
                            </span>
                          )}
                          <span className="text-[10px] text-black/55 font-mono">
                            {formatDate(product.createdAt)}
                          </span>
                        </div>

                        <h4 className="mt-1 font-bold text-black text-base truncate">
                          {product.name}
                        </h4>

                        {product.description && (
                          <p className="mt-0.5 text-xs text-black/65 line-clamp-1">
                            {product.description}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between border-t border-black/10 pt-3">
                      <span className="text-lg font-black text-black font-mono">
                        {formatPrice(product.price)}
                      </span>

                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteProduct(product.id, product.name);
                        }}
                        disabled={deletingId === product.id}
                        className="flex items-center gap-1 rounded-lg border border-red-300 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 transition hover:bg-red-100 cursor-pointer"
                      >
                        <svg
                          className="h-3.5 w-3.5"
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
                        <span>Delete</span>
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </>
          )}
        </section>

        <footer className="mt-8 text-center text-xs text-black/55 font-mono">
          Street11Store Admin Management
        </footer>
      </div>
    </main>
  );
}
