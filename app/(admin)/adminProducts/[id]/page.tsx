"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { auth } from "@/app/lib/firebase";
import { onAuthStateChanged, type User } from "firebase/auth";
import Loading from "@/app/components/loading";

type CustomizationMethod = "normal" | "embroidery" | "sublimation";

interface Product {
  id: string;
  name: string;
  price: number;
  currency: string;
  description: string;
  customizationMethod: CustomizationMethod;
  images: string[];
  imageUrl?: string;
  createdAt: string | null;
  updatedAt: string | null;
}

interface ImagePreview {
  file: File;
  preview: string;
}

// Default export: provides the Suspense boundary required for useParams()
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

  // Product state
  const [product, setProduct] = useState<Product | null>(null);

  // Editable fields
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [description, setDescription] = useState("");
  const [customizationMethod, setCustomizationMethod] =
    useState<CustomizationMethod>("normal");

  // Image state
  const [newImages, setNewImages] = useState<ImagePreview[]>([]);

  // UI state
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  const [editMode, setEditMode] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Keep track of preview URLs for unmount cleanup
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

  // Fetch product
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

        setProduct(fetchedProduct);

        setName(fetchedProduct.name);
        setPrice(String(fetchedProduct.price));
        setDescription(fetchedProduct.description);
        setCustomizationMethod(fetchedProduct.customizationMethod);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Something went wrong.");
      } finally {
        setLoading(false);
      }
    },
    [productId]
  );

  // Firebase authentication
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

  // Handle new image selection
  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(e.target.files || []);

    setError("");
    setSuccess("");

    if (selectedFiles.length + newImages.length > 3) {
      setError("You can select a maximum of 3 new images.");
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

  // Remove newly selected image
  const removeNewImage = (index: number) => {
    setNewImages((prev) => {
      URL.revokeObjectURL(prev[index].preview);
      return prev.filter((_, i) => i !== index);
    });
  };

  // Cancel editing
  const handleCancel = () => {
    if (!product) return;

    newImages.forEach((image) => {
      URL.revokeObjectURL(image.preview);
    });

    setNewImages([]);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }

    setName(product.name);
    setPrice(String(product.price));
    setDescription(product.description);
    setCustomizationMethod(product.customizationMethod);

    setEditMode(false);
    setError("");
    setSuccess("");
  };

  // Update product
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

    if (!["normal", "embroidery", "sublimation"].includes(customizationMethod)) {
      setError("Select a valid customization method.");
      return;
    }

    if (newImages.length > 3) {
      setError("Maximum 3 images are allowed.");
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
      formData.append("customizationMethod", customizationMethod);

      // If new images are selected, they replace existing images.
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

      setProduct(data.product);

      setName(data.product.name);
      setPrice(String(data.product.price));
      setDescription(data.product.description);
      setCustomizationMethod(data.product.customizationMethod);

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

  // Loading
  if (authLoading || loading) {
    return <Loading />;
  }

  if (!product) {
    return (
      <main className="min-h-screen bg-black text-white flex items-center justify-center px-4">
        <div className="max-w-md w-full bg-[#111] border border-gray-800 rounded-2xl p-8 text-center">
          <div className="text-5xl mb-4">!</div>

          <h1 className="text-xl font-bold mb-3">Product Not Found</h1>

          <p className="text-gray-400 text-sm mb-6">
            {error || "This product does not exist or could not be loaded."}
          </p>

          <button
            onClick={() => router.push("/adminProducts")}
            className="bg-yellow-400 text-black font-bold px-6 py-3 rounded-xl hover:bg-yellow-300"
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

  return (
    <main className="min-h-screen bg-black text-white px-4 py-6 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5 mb-8">
          <div>
            <p className="text-yellow-400 text-xs font-bold tracking-[0.3em] mb-2">
              STREET 11 STORE
            </p>

            <h1 className="text-3xl sm:text-4xl font-black">
              Product <span className="text-yellow-400">Details</span>
            </h1>

            <p className="text-gray-500 text-sm mt-2 break-all">
              Product ID: {product.id}
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => router.push("/adminProducts")}
              className="border border-gray-700 hover:border-yellow-400 px-5 py-3 rounded-xl text-sm font-semibold transition"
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
                className="bg-yellow-400 hover:bg-yellow-300 text-black font-bold px-6 py-3 rounded-xl transition"
              >
                ✎ Edit Product
              </button>
            )}
          </div>
        </header>

        {/* Notifications */}
        {error && (
          <div className="mb-6 bg-red-500/10 border border-red-500/30 text-red-400 p-4 rounded-xl text-sm">
            {error}
          </div>
        )}

        {success && (
          <div className="mb-6 bg-green-500/10 border border-green-500/30 text-green-400 p-4 rounded-xl text-sm">
            {success}
          </div>
        )}

        <form onSubmit={handleUpdate}>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left: Product images */}
            <section className="lg:col-span-1 bg-[#111] border border-[#292929] rounded-2xl p-5 sm:p-6 h-fit">
              <div className="flex justify-between items-center mb-5">
                <h2 className="font-bold text-lg">Product Images</h2>

                <span className="text-yellow-400 text-xs">
                  {existingImages.length} Images
                </span>
              </div>

              {/* Existing images */}
              <div className="grid grid-cols-2 gap-3">
                {existingImages.map((image, index) => (
                  <div
                    key={`${image}-${index}`}
                    className="relative aspect-square rounded-xl overflow-hidden border border-gray-800"
                  >
                    <img
                      src={image}
                      alt={`Product image ${index + 1}`}
                      className="w-full h-full object-cover"
                    />

                    <span className="absolute bottom-2 left-2 bg-black/80 text-yellow-400 text-xs px-2 py-1 rounded-md">
                      {index + 1}
                    </span>
                  </div>
                ))}
              </div>

              {/* New images */}
              {editMode && (
                <div className="mt-6 space-y-4">
                  <div className="border-t border-gray-800 pt-5">
                    <h3 className="font-semibold text-sm mb-2">
                      Replace Product Images
                    </h3>

                    <p className="text-xs text-gray-500 mb-4">
                      Selecting new images will replace all existing images.
                      Leave empty to keep the current images.
                    </p>

                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      multiple
                      onChange={handleImageChange}
                      className="hidden"
                    />

                    {newImages.length < 3 && (
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="w-full border-2 border-dashed border-gray-700 hover:border-yellow-400 rounded-xl p-6 text-center transition"
                      >
                        <span className="text-yellow-400 text-3xl">+</span>

                        <p className="text-sm font-semibold mt-2">
                          Choose New Images
                        </p>

                        <p className="text-xs text-gray-500 mt-1">
                          JPG, PNG, WEBP • Maximum 5MB
                        </p>
                      </button>
                    )}
                  </div>

                  {newImages.length > 0 && (
                    <>
                      <p className="text-xs text-yellow-400 font-semibold">
                        New images: {newImages.length}/3
                      </p>

                      <div className="grid grid-cols-2 gap-3">
                        {newImages.map((image, index) => (
                          <div
                            key={image.preview}
                            className="relative aspect-square rounded-xl overflow-hidden border border-yellow-400/50"
                          >
                            <img
                              src={image.preview}
                              alt={`New image ${index + 1}`}
                              className="w-full h-full object-cover"
                            />

                            <button
                              type="button"
                              onClick={() => removeNewImage(index)}
                              aria-label={`Remove new image ${index + 1}`}
                              className="absolute top-2 right-2 w-8 h-8 rounded-full bg-red-600 text-white font-bold"
                            >
                              ×
                            </button>

                            <span className="absolute bottom-2 left-2 bg-black/80 text-yellow-400 text-xs px-2 py-1 rounded">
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
            <section className="lg:col-span-2 bg-[#111] border border-[#292929] rounded-2xl p-5 sm:p-8">
              <div className="flex items-center justify-between gap-3 border-b border-gray-800 pb-5 mb-6">
                <div>
                  <h2 className="text-xl font-bold">Product Information</h2>

                  <p className="text-gray-500 text-xs mt-1">
                    {editMode
                      ? "Update your product information below."
                      : "Complete product information."}
                  </p>
                </div>

                <span
                  className={`text-xs px-3 py-2 rounded-full font-semibold ${
                    editMode
                      ? "bg-yellow-400/10 text-yellow-400"
                      : "bg-green-400/10 text-green-400"
                  }`}
                >
                  {editMode ? "EDIT MODE" : "VIEW MODE"}
                </span>
              </div>

              <div className="space-y-6">
                {/* Product Name */}
                <div>
                  <label className="block text-sm font-semibold mb-2">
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
                      className="w-full bg-black border border-gray-700 focus:border-yellow-400 rounded-xl px-4 py-3 outline-none transition"
                    />
                  ) : (
                    <div className="bg-black border border-gray-800 rounded-xl px-4 py-3">
                      {product.name}
                    </div>
                  )}
                </div>

                {/* Price */}
                <div>
                  <label className="block text-sm font-semibold mb-2">
                    Price
                  </label>

                  {editMode ? (
                    <div className="relative">
                      <span className="absolute left-4 top-3 text-yellow-400 font-bold">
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
                        className="w-full bg-black border border-gray-700 focus:border-yellow-400 rounded-xl pl-9 pr-4 py-3 outline-none transition"
                      />
                    </div>
                  ) : (
                    <div className="bg-black border border-gray-800 rounded-xl px-4 py-3 text-yellow-400 font-bold text-xl">
                      ₹{product.price.toLocaleString("en-IN")}
                    </div>
                  )}
                </div>

                {/* Customization Method */}
                <div>
                  <label className="block text-sm font-semibold mb-2">
                    Customization Method
                  </label>

                  {editMode ? (
                    <select
                      value={customizationMethod}
                      onChange={(e) =>
                        setCustomizationMethod(
                          e.target.value as CustomizationMethod
                        )
                      }
                      required
                      className="w-full bg-black border border-gray-700 focus:border-yellow-400 rounded-xl px-4 py-3 outline-none transition"
                    >
                      <option value="normal">Normal</option>
                      <option value="embroidery">Embroidery</option>
                      <option value="sublimation">Sublimation</option>
                    </select>
                  ) : (
                    <div className="bg-black border border-gray-800 rounded-xl px-4 py-3">
                      <span className="inline-block bg-yellow-400/10 text-yellow-400 px-3 py-1.5 rounded-lg text-sm font-semibold capitalize">
                        {product.customizationMethod}
                      </span>
                    </div>
                  )}
                </div>

                {/* Description */}
                <div>
                  <label className="block text-sm font-semibold mb-2">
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
                        className="w-full bg-black border border-gray-700 focus:border-yellow-400 rounded-xl px-4 py-3 outline-none resize-none transition"
                      />

                      <p className="text-xs text-gray-500 text-right mt-1">
                        {description.length}/2000
                      </p>
                    </>
                  ) : (
                    <div className="bg-black border border-gray-800 rounded-xl px-4 py-4 text-gray-300 whitespace-pre-wrap min-h-32">
                      {product.description}
                    </div>
                  )}
                </div>
              </div>

              {/* Product metadata */}
              <div className="border-t border-gray-800 mt-8 pt-6 space-y-4">
                <h3 className="font-bold text-sm text-yellow-400">
                  Product Metadata
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="bg-black rounded-xl p-4 border border-gray-800">
                    <p className="text-xs text-gray-500 mb-2">Product ID</p>
                    <p className="text-xs font-mono break-all">{product.id}</p>
                  </div>

                  <div className="bg-black rounded-xl p-4 border border-gray-800">
                    <p className="text-xs text-gray-500 mb-2">Currency</p>
                    <p className="font-semibold">{product.currency || "INR"}</p>
                  </div>

                  <div className="bg-black rounded-xl p-4 border border-gray-800">
                    <p className="text-xs text-gray-500 mb-2">Created At</p>
                    <p className="text-sm">{formatDate(product.createdAt)}</p>
                  </div>

                  <div className="bg-black rounded-xl p-4 border border-gray-800">
                    <p className="text-xs text-gray-500 mb-2">Last Updated</p>
                    <p className="text-sm">{formatDate(product.updatedAt)}</p>
                  </div>
                </div>
              </div>

              {/* Edit actions */}
              {editMode && (
                <div className="border-t border-gray-800 mt-8 pt-6 flex flex-col sm:flex-row gap-3">
                  <button
                    type="submit"
                    disabled={saving}
                    className="flex-1 bg-yellow-400 hover:bg-yellow-300 disabled:opacity-50 disabled:cursor-not-allowed text-black font-black rounded-xl py-4 transition flex justify-center items-center gap-3"
                  >
                    {saving ? (
                      <>
                        <span className="w-5 h-5 border-2 border-black border-t-transparent rounded-full animate-spin" />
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
                    className="border border-gray-700 hover:border-red-400 hover:text-red-400 px-8 py-4 rounded-xl font-semibold transition disabled:opacity-50"
                  >
                    CANCEL
                  </button>
                </div>
              )}
            </section>
          </div>
        </form>

        <footer className="text-center text-xs text-gray-600 mt-10 pb-5">
          © {new Date().getFullYear()} STREET 11 STORE. ALL RIGHTS RESERVED.
        </footer>
      </div>
    </main>
  );
}