"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Image from "next/image";
import { auth } from "@/app/lib/firebase";
import { onAuthStateChanged, type User } from "firebase/auth";
import Loading from "@/app/components/loading";
import {
  formatCustomizationMethod,
  formatProductSection,
  getCustomizationMethodsForSection,
  isValidCustomizationForSection,
  normalizeProductSection,
  PRODUCT_SECTION_OPTIONS,
  type ProductCustomizationMethod,
  type ProductSection,
} from "@/app/types/shop";

type SleeveVariant = "full-sleeve" | "half-sleeve" | "five-sleeve";

interface Product {
  id: string;
  name: string;
  price: number;
  currency: string;
  description: string;
  section?: ProductSection;
  customizationMethod: ProductCustomizationMethod | string;
  sleeveVariant?: SleeveVariant | string;
  images: string[];
  imageUrl?: string;
  createdAt: string | null;
  updatedAt: string | null;
}

interface ImagePreview {
  file: File;
  preview: string;
}

export default function AdminProductDetailsPage() {
  return (
    <Suspense fallback={<Loading />}>
      <AdminProductDetailsClient />
    </Suspense>
  );
}

function AdminProductDetailsClient() {
  const params = useParams<{ id: string }>();
  const router = useRouter();

  const productId = params.id;
  const fileInputRef = useRef<HTMLInputElement>(null);
  const previewsRef = useRef<ImagePreview[]>([]);

  const [product, setProduct] = useState<Product | null>(null);

  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [description, setDescription] = useState("");
  const [section, setSection] = useState<ProductSection>("normal");
  const [customizationMethod, setCustomizationMethod] =
    useState<ProductCustomizationMethod>("normal");
  const [sleeveVariant, setSleeveVariant] =
    useState<SleeveVariant>("full-sleeve");

  const [keptExistingImages, setKeptExistingImages] = useState<string[]>([]);
  const [newImages, setNewImages] = useState<ImagePreview[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  const [editMode, setEditMode] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    previewsRef.current = newImages;
  }, [newImages]);

  useEffect(() => {
    return () => {
      previewsRef.current.forEach((image) => {
        URL.revokeObjectURL(image.preview);
      });
    };
  }, []);

  const fetchProduct = useCallback(
    async (user: User) => {
      try {
        setLoading(true);
        setError("");

        const token = await user.getIdToken();

        const response = await fetch(
          `/api/adminProducts/${encodeURIComponent(productId)}`,
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${token}`,
            },
            cache: "no-store",
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Failed to fetch product.");
        }

        const fetchedProduct: Product = data.product;
        const resolvedSection = normalizeProductSection(fetchedProduct.section);
        const resolvedSleeve =
          fetchedProduct.sleeveVariant === "half-sleeve" ||
          fetchedProduct.sleeveVariant === "five-sleeve"
            ? fetchedProduct.sleeveVariant
            : "full-sleeve";

        setProduct(fetchedProduct);
        const initialImages = fetchedProduct.images?.length
          ? fetchedProduct.images
          : fetchedProduct.imageUrl
            ? [fetchedProduct.imageUrl]
            : [];
        setKeptExistingImages(initialImages);
        setName(fetchedProduct.name);
        setPrice(String(fetchedProduct.price));
        setDescription(fetchedProduct.description);
        setSection(resolvedSection);
        setCustomizationMethod(
          isValidCustomizationForSection(
            fetchedProduct.customizationMethod,
            resolvedSection
          )
            ? fetchedProduct.customizationMethod
            : getCustomizationMethodsForSection(resolvedSection)[0]
        );
        setSleeveVariant(resolvedSleeve);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Something went wrong.");
      } finally {
        setLoading(false);
      }
    },
    [productId]
  );

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        router.replace("/adminLogin");
        return;
      }

      setAuthLoading(false);
      await fetchProduct(user);
    });

    return () => unsubscribe();
  }, [router, fetchProduct]);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(e.target.files || []);

    setError("");
    setSuccess("");

    if (keptExistingImages.length + newImages.length + selectedFiles.length > 3) {
      setError("A product can have a maximum of 3 images total.");
      e.target.value = "";
      return;
    }

    const invalidFile = selectedFiles.find(
      (file) => !["image/jpeg", "image/png", "image/webp"].includes(file.type)
    );

    if (invalidFile) {
      setError("Only JPG, PNG and WEBP images are allowed.");
      e.target.value = "";
      return;
    }

    const oversizedFile = selectedFiles.find(
      (file) => file.size === 0 || file.size > 5 * 1024 * 1024
    );

    if (oversizedFile) {
      setError("Each image must be smaller than 5MB.");
      e.target.value = "";
      return;
    }

    const previews = selectedFiles.map((file) => ({
      file,
      preview: URL.createObjectURL(file),
    }));

    setNewImages((prev) => [...prev, ...previews]);
    e.target.value = "";
  };

  const removeExistingImage = (index: number) => {
    if (keptExistingImages.length + newImages.length <= 1) {
      setError("A product must have at least 1 image. Add a new image before removing the last one.");
      return;
    }
    setError("");
    setKeptExistingImages((prev) => prev.filter((_, i) => i !== index));
  };

  const removeNewImage = (index: number) => {
    setNewImages((prev) => {
      URL.revokeObjectURL(prev[index].preview);
      return prev.filter((_, i) => i !== index);
    });
  };

  const handleCancel = () => {
    if (!product) return;

    newImages.forEach((image) => {
      URL.revokeObjectURL(image.preview);
    });

    setNewImages([]);
    const initialImages = product.images?.length
      ? product.images
      : product.imageUrl
        ? [product.imageUrl]
        : [];
    setKeptExistingImages(initialImages);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }

    const resolvedSection = normalizeProductSection(product.section);
    const resolvedSleeve =
      product.sleeveVariant === "half-sleeve" ||
      product.sleeveVariant === "five-sleeve"
        ? product.sleeveVariant
        : "full-sleeve";

    setName(product.name);
    setPrice(String(product.price));
    setDescription(product.description);
    setSection(resolvedSection);
    setCustomizationMethod(
      isValidCustomizationForSection(
        product.customizationMethod,
        resolvedSection
      )
        ? product.customizationMethod
        : getCustomizationMethodsForSection(resolvedSection)[0]
    );
    setSleeveVariant(resolvedSleeve);

    setEditMode(false);
    setError("");
    setSuccess("");
  };

  const handleUpdate = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (!name.trim() || !description.trim()) {
      setError("Please fill in all required fields.");
      return;
    }

    if (name.trim().length > 100) {
      setError("Product name cannot exceed 100 characters.");
      return;
    }

    if (description.trim().length > 2000) {
      setError("Description cannot exceed 2000 characters.");
      return;
    }

    const numericPrice = Number(price);

    if (
      !Number.isFinite(numericPrice) ||
      numericPrice <= 0 ||
      !Number.isSafeInteger(Math.round(numericPrice * 100))
    ) {
      setError("Enter a valid product price.");
      return;
    }

    if (!isValidCustomizationForSection(customizationMethod, section)) {
      setError("Select a valid customization method.");
      return;
    }

    if (
      !["full-sleeve", "half-sleeve", "five-sleeve"].includes(sleeveVariant)
    ) {
      setError("Select a valid sleeve variant.");
      return;
    }

    const totalImagesCount = keptExistingImages.length + newImages.length;

    if (totalImagesCount < 1 || totalImagesCount > 3) {
      setError("Product must have between 1 and 3 images.");
      return;
    }

    const user = auth.currentUser;

    if (!user) {
      router.replace("/adminLogin");
      return;
    }

    try {
      setSaving(true);

      const token = await user.getIdToken();

      const formData = new FormData();

      formData.append("name", name.trim());
      formData.append("price", String(numericPrice));
      formData.append("description", description.trim());
      formData.append("section", section);
      formData.append("customizationMethod", customizationMethod);
      formData.append("sleeveVariant", sleeveVariant);
      formData.append("keptImages", JSON.stringify(keptExistingImages));

      newImages.forEach(({ file }) => {
        formData.append("images", file);
      });

      const response = await fetch(
        `/api/adminProducts/${encodeURIComponent(productId)}`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
          },
          body: formData,
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to update product.");
      }

      const updatedSection = normalizeProductSection(data.product.section);
      const updatedSleeve =
        data.product.sleeveVariant === "half-sleeve" ||
        data.product.sleeveVariant === "five-sleeve"
          ? data.product.sleeveVariant
          : "full-sleeve";

      setProduct(data.product);
      const savedImages = data.product.images?.length
        ? data.product.images
        : data.product.imageUrl
          ? [data.product.imageUrl]
          : [];
      setKeptExistingImages(savedImages);
      setName(data.product.name);
      setPrice(String(data.product.price));
      setDescription(data.product.description);
      setSection(updatedSection);
      setCustomizationMethod(
        isValidCustomizationForSection(
          data.product.customizationMethod,
          updatedSection
        )
          ? data.product.customizationMethod
          : getCustomizationMethodsForSection(updatedSection)[0]
      );
      setSleeveVariant(updatedSleeve);

      newImages.forEach((image) => {
        URL.revokeObjectURL(image.preview);
      });

      setNewImages([]);

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }

      setEditMode(false);
      setSuccess("Product updated successfully!");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setSaving(false);
    }
  };

  if (authLoading || loading) {
    return <Loading />;
  }

  if (!product) {
    return (
      <main className="min-h-screen bg-[#F7F5F0] text-black flex items-center justify-center px-4">
        <div className="max-w-md w-full bg-white border border-black/15 rounded-2xl p-8 text-center shadow-editorial">
          <div className="text-5xl font-bebas mb-4 text-black">!</div>

          <h1 className="font-bebas text-3xl uppercase tracking-wide mb-3 text-black">
            Product Not Found
          </h1>

          <p className="text-black/65 text-sm mb-6">
            {error || "This product does not exist or could not be loaded."}
          </p>

          <button
            onClick={() => router.push("/adminProducts")}
            className="bg-[#FAF9F6] border-2 border-black text-black hover:bg-black hover:text-[#FAF9F6] font-bold px-6 py-3 rounded-xl transition cursor-pointer"
          >
            Back to Products
          </button>
        </div>
      </main>
    );
  }

  const formatDate = (date: string | null) => {
    if (!date) return "Not available";

    return new Date(date).toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  };

  const existingImages = product.images.length
    ? product.images
    : product.imageUrl
      ? [product.imageUrl]
      : [];

  const displayedExistingImages = editMode ? keptExistingImages : existingImages;
  const totalSelectedImages = keptExistingImages.length + newImages.length;

  return (
    <main className="min-h-screen bg-[#F7F5F0] text-black px-4 py-6 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5 mb-8 border-b border-black/15 pb-6">
          <div>
            <div className="flex items-center gap-2.5 mb-2">
              <Image
                src="/logo2.png"
                alt="Street 11 Store"
                width={80}
                height={40}
                className="h-6 w-auto object-contain"
              />
              <p className="text-black/65 font-mono text-xs font-bold tracking-[0.3em]">
                STREET 11 STORE
              </p>
            </div>

            <h1 className="font-bebas text-4xl sm:text-5xl uppercase tracking-wide text-black leading-none">
              Product Details
            </h1>

            <p className="text-black/60 font-mono text-xs mt-2 break-all">
              Product ID: {product.id}
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => router.push("/adminProducts")}
              className="border border-black/20 bg-white hover:border-black hover:bg-[#EFECE4] text-black px-5 py-3 rounded-xl text-sm font-semibold transition cursor-pointer"
            >
              ← Back
            </button>

            {!editMode && (
              <button
                type="button"
                onClick={() => {
                  setError("");
                  setSuccess("");
                  setEditMode(true);
                }}
                className="bg-[#FAF9F6] border-2 border-black hover:bg-black text-black hover:text-[#FAF9F6] font-bold px-6 py-3 rounded-xl transition cursor-pointer"
              >
                ✎ Edit Product
              </button>
            )}
          </div>
        </header>

        {/* Notifications */}
        {error && (
          <div className="mb-6 bg-red-50 border border-red-300 text-red-700 p-4 rounded-xl text-sm">
            {error}
          </div>
        )}

        {success && (
          <div className="mb-6 bg-emerald-50 border border-emerald-300 text-emerald-800 p-4 rounded-xl text-sm">
            {success}
          </div>
        )}

        <form onSubmit={handleUpdate}>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left: Product images */}
            <section className="lg:col-span-1 bg-white border border-black/15 rounded-2xl p-5 sm:p-6 h-fit shadow-editorial">
              <div className="flex justify-between items-center mb-5">
                <h2 className="font-bebas text-2xl uppercase tracking-wide text-black">
                  Product Images
                </h2>

                <span className="text-black font-mono text-xs font-bold bg-[#EFECE4] px-2.5 py-1 rounded border border-black/15">
                  {editMode ? `${totalSelectedImages}/3` : `${displayedExistingImages.length} Images`}
                </span>
              </div>

              {/* Existing images */}
              <div className="grid grid-cols-2 gap-3">
                {displayedExistingImages.map((image, index) => (
                  <div
                    key={`${image}-${index}`}
                    className="relative aspect-square rounded-xl overflow-hidden border border-black/15 bg-[#EFECE4]"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={image}
                      alt={`Product image ${index + 1}`}
                      className="w-full h-full object-cover"
                    />

                    {editMode && totalSelectedImages > 1 && (
                      <button
                        type="button"
                        onClick={() => removeExistingImage(index)}
                        aria-label={`Delete existing image ${index + 1}`}
                        className="absolute top-2 right-2 w-8 h-8 rounded-full bg-red-600 hover:bg-red-700 text-white font-bold cursor-pointer"
                      >
                        ×
                      </button>
                    )}

                    <span className="absolute bottom-2 left-2 bg-[#FAF9F6]/90 border border-black/20 text-black text-xs px-2 py-1 rounded-md font-mono font-bold">
                      {index + 1}
                    </span>
                  </div>
                ))}
              </div>

              {/* New images */}
              {editMode && (
                <div className="mt-6 space-y-4">
                  <div className="border-t border-black/10 pt-5">
                    <h3 className="font-semibold text-sm mb-2 text-black">
                      Manage Product Images
                    </h3>

                    <p className="text-xs text-black/60 mb-4">
                      Remove unwanted existing images or add new ones (1–3 images total). Removed images are deleted from Firebase Storage when you save.
                    </p>

                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      multiple
                      onChange={handleImageChange}
                      className="hidden"
                    />

                    {totalSelectedImages < 3 && (
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="w-full border-2 border-dashed border-black/25 hover:border-black rounded-xl p-6 text-center transition bg-[#FAF9F6] cursor-pointer"
                      >
                        <span className="text-black text-3xl">+</span>

                        <p className="text-sm font-semibold mt-2 text-black">
                          Add Images ({3 - totalSelectedImages} remaining)
                        </p>

                        <p className="text-xs text-black/55 mt-1">
                          JPG, PNG, WEBP • Maximum 5MB
                        </p>
                      </button>
                    )}
                  </div>

                  {newImages.length > 0 && (
                    <>
                      <p className="text-xs text-black font-semibold font-mono">
                        New images: {newImages.length}/3
                      </p>

                      <div className="grid grid-cols-2 gap-3">
                        {newImages.map((image, index) => (
                          <div
                            key={image.preview}
                            className="relative aspect-square rounded-xl overflow-hidden border-2 border-black bg-[#EFECE4]"
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={image.preview}
                              alt={`New image ${index + 1}`}
                              className="w-full h-full object-cover"
                            />

                            <button
                              type="button"
                              onClick={() => removeNewImage(index)}
                              aria-label={`Remove new image ${index + 1}`}
                              className="absolute top-2 right-2 w-8 h-8 rounded-full bg-red-600 text-white font-bold cursor-pointer"
                            >
                              ×
                            </button>

                            <span className="absolute bottom-2 left-2 bg-[#FAF9F6]/90 border border-black/20 text-black text-xs px-2 py-1 rounded font-mono font-bold">
                              New {index + 1}
                            </span>
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              )}
            </section>

            {/* Right: Product information */}
            <section className="lg:col-span-2 bg-white border border-black/15 rounded-2xl p-5 sm:p-8 shadow-editorial">
              <div className="flex items-center justify-between gap-3 border-b border-black/10 pb-5 mb-6">
                <div>
                  <h2 className="font-bebas text-2xl uppercase tracking-wide text-black">
                    Product Information
                  </h2>

                  <p className="text-black/60 text-xs mt-1">
                    {editMode
                      ? "Update your product information below."
                      : "Complete product information."}
                  </p>
                </div>

                <span
                  className={`text-xs px-3 py-2 rounded-full font-mono font-semibold border ${
                    editMode
                      ? "bg-[#EFECE4] text-black border-black"
                      : "bg-emerald-50 text-emerald-800 border-emerald-300"
                  }`}
                >
                  {editMode ? "EDIT MODE" : "VIEW MODE"}
                </span>
              </div>

              <div className="space-y-6">
                {/* Product Name */}
                <div>
                  <label className="block text-sm font-semibold mb-2 text-black">
                    Product Name
                  </label>

                  {editMode ? (
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      maxLength={100}
                      required
                      placeholder="Product name"
                      className="w-full bg-[#FAF9F6] border border-black/20 focus:border-black rounded-xl px-4 py-3 outline-none transition text-black"
                    />
                  ) : (
                    <div className="bg-[#FAF9F6] border border-black/10 rounded-xl px-4 py-3 text-black font-medium">
                      {product.name}
                    </div>
                  )}
                </div>

                {/* Price */}
                <div>
                  <label className="block text-sm font-semibold mb-2 text-black">
                    Price
                  </label>

                  {editMode ? (
                    <div className="relative">
                      <span className="absolute left-4 top-3 text-black font-bold">
                        ₹
                      </span>

                      <input
                        type="number"
                        value={price}
                        onChange={(e) => setPrice(e.target.value)}
                        min="0.01"
                        step="0.01"
                        required
                        placeholder="Enter price"
                        className="w-full bg-[#FAF9F6] border border-black/20 focus:border-black rounded-xl pl-9 pr-4 py-3 outline-none transition text-black"
                      />
                    </div>
                  ) : (
                    <div className="bg-[#FAF9F6] border border-black/10 rounded-xl px-4 py-3 text-black font-bold text-xl font-mono">
                      ₹{product.price.toLocaleString("en-IN")}
                    </div>
                  )}
                </div>

                {/* Product Section */}
                <div>
                  <label className="block text-sm font-semibold mb-2 text-black">
                    Product Section
                  </label>

                  {editMode ? (
                    <select
                      value={section}
                      onChange={(e) => {
                        const nextSection = e.target.value as ProductSection;
                        setSection(nextSection);
                        const allowed =
                          getCustomizationMethodsForSection(nextSection);
                        if (!allowed.includes(customizationMethod)) {
                          setCustomizationMethod(allowed[0]);
                        }
                      }}
                      required
                      className="w-full bg-[#FAF9F6] border border-black/20 focus:border-black rounded-xl px-4 py-3 outline-none transition text-black"
                    >
                      {PRODUCT_SECTION_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <div className="bg-[#FAF9F6] border border-black/10 rounded-xl px-4 py-3">
                      <span className="inline-block bg-[#EFECE4] border border-black/20 text-black px-3 py-1.5 rounded-lg text-sm font-semibold">
                        {formatProductSection(product.section)}
                      </span>
                    </div>
                  )}
                </div>

                {/* Customization Method */}
                <div>
                  <label className="block text-sm font-semibold mb-2 text-black">
                    Customization Method
                  </label>

                  {editMode ? (
                    <select
                      value={customizationMethod}
                      onChange={(e) =>
                        setCustomizationMethod(
                          e.target.value as ProductCustomizationMethod
                        )
                      }
                      required
                      className="w-full bg-[#FAF9F6] border border-black/20 focus:border-black rounded-xl px-4 py-3 outline-none transition text-black"
                    >
                      {getCustomizationMethodsForSection(section).map(
                        (method) => (
                          <option key={method} value={method}>
                            {formatCustomizationMethod(method)}
                          </option>
                        )
                      )}
                    </select>
                  ) : (
                    <div className="bg-[#FAF9F6] border border-black/10 rounded-xl px-4 py-3">
                      <span className="inline-block bg-[#EFECE4] border border-black/20 text-black px-3 py-1.5 rounded-lg text-sm font-semibold">
                        {formatCustomizationMethod(product.customizationMethod)}
                      </span>
                    </div>
                  )}
                </div>

                {/* Sleeve Variant */}
                <div>
                  <label className="block text-sm font-semibold mb-2 text-black">
                    Sleeve Variant
                  </label>

                  {editMode ? (
                    <select
                      value={sleeveVariant}
                      onChange={(e) =>
                        setSleeveVariant(e.target.value as SleeveVariant)
                      }
                      required
                      className="w-full bg-[#FAF9F6] border border-black/20 focus:border-black rounded-xl px-4 py-3 outline-none transition text-black"
                    >
                      <option value="full-sleeve">Full Sleeve</option>
                      <option value="half-sleeve">Half Sleeve</option>
                      <option value="five-sleeve">Five Sleeve</option>
                    </select>
                  ) : (
                    <div className="bg-[#FAF9F6] border border-black/10 rounded-xl px-4 py-3">
                      <span className="inline-block bg-[#EFECE4] border border-black/20 text-black px-3 py-1.5 rounded-lg text-sm font-semibold capitalize">
                        {(product.sleeveVariant || "full-sleeve").replace(
                          /-/g,
                          " "
                        )}
                      </span>
                    </div>
                  )}
                </div>

                {/* Description */}
                <div>
                  <label className="block text-sm font-semibold mb-2 text-black">
                    Description
                  </label>

                  {editMode ? (
                    <>
                      <textarea
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        rows={7}
                        maxLength={2000}
                        required
                        placeholder="Product description..."
                        className="w-full bg-[#FAF9F6] border border-black/20 focus:border-black rounded-xl px-4 py-3 outline-none resize-none transition text-black"
                      />

                      <p className="text-xs text-black/55 text-right mt-1">
                        {description.length}/2000
                      </p>
                    </>
                  ) : (
                    <div className="bg-[#FAF9F6] border border-black/10 rounded-xl px-4 py-4 text-black/80 whitespace-pre-wrap min-h-32">
                      {product.description}
                    </div>
                  )}
                </div>
              </div>

              {/* Product metadata */}
              <div className="border-t border-black/10 mt-8 pt-6 space-y-4">
                <h3 className="font-mono font-bold text-sm uppercase tracking-wider text-black">
                  Product Metadata
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="bg-[#FAF9F6] rounded-xl p-4 border border-black/10">
                    <p className="text-xs text-black/55 mb-2">Product ID</p>
                    <p className="text-xs font-mono break-all text-black">
                      {product.id}
                    </p>
                  </div>

                  <div className="bg-[#FAF9F6] rounded-xl p-4 border border-black/10">
                    <p className="text-xs text-black/55 mb-2">Currency</p>
                    <p className="font-semibold text-black">
                      {product.currency || "INR"}
                    </p>
                  </div>

                  <div className="bg-[#FAF9F6] rounded-xl p-4 border border-black/10">
                    <p className="text-xs text-black/55 mb-2">Created At</p>
                    <p className="text-sm text-black">
                      {formatDate(product.createdAt)}
                    </p>
                  </div>

                  <div className="bg-[#FAF9F6] rounded-xl p-4 border border-black/10">
                    <p className="text-xs text-black/55 mb-2">Last Updated</p>
                    <p className="text-sm text-black">
                      {formatDate(product.updatedAt)}
                    </p>
                  </div>
                </div>
              </div>

              {/* Edit actions */}
              {editMode && (
                <div className="border-t border-black/10 mt-8 pt-6 flex flex-col sm:flex-row gap-3">
                  <button
                    type="submit"
                    disabled={saving}
                    className="flex-1 bg-[#FAF9F6] border-2 border-black hover:bg-black text-black hover:text-[#FAF9F6] disabled:opacity-50 disabled:cursor-not-allowed font-black rounded-xl py-4 transition flex justify-center items-center gap-3 cursor-pointer uppercase tracking-wider"
                  >
                    {saving ? (
                      <>
                        <span className="w-5 h-5 border-2 border-current border-t-transparent rounded-full animate-spin" />
                        SAVING CHANGES...
                      </>
                    ) : (
                      "SAVE CHANGES"
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleCancel}
                    disabled={saving}
                    className="border border-black/25 bg-white text-black hover:border-red-500 hover:text-red-700 px-8 py-4 rounded-xl font-semibold transition disabled:opacity-50 cursor-pointer"
                  >
                    CANCEL
                  </button>
                </div>
              )}
            </section>
          </div>
        </form>

        <footer className="text-center text-xs text-black/55 mt-10 pb-5 font-mono">
          © {new Date().getFullYear()} STREET 11 STORE. ALL RIGHTS RESERVED.
        </footer>
      </div>
    </main>
  );
}
