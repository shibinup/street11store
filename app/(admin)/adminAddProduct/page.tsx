
"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { auth } from "@/app/lib/firebase";
import { onAuthStateChanged } from "firebase/auth";
import Loading from "@/app/components/loading";

interface ImagePreview {
  file: File;
  preview: string;
}

type CustomizationMethod = "normal" | "embroidery" | "sublimation";
type SleeveVariant = "full-sleeve" | "half-sleeve" | "five-sleeve";

export default function AddProductPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [description, setDescription] = useState("");

  const [customizationMethod, setCustomizationMethod] =
    useState<CustomizationMethod>("normal");

  const [sleeveVariant, setSleeveVariant] =
    useState<SleeveVariant>("full-sleeve");

  const [images, setImages] = useState<ImagePreview[]>([]);
  const [loading, setLoading] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Check authentication
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (!user) {
        router.replace("/adminLogin");
      } else {
        setAuthLoading(false);
      }
    });

    return () => unsubscribe();
  }, [router]);

  // Clean up preview URLs
  useEffect(() => {
    return () => {
      images.forEach((image) =>
        URL.revokeObjectURL(image.preview)
      );
    };
  }, [images]);

  // Handle image selection
  const handleImageChange = (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const selectedFiles = Array.from(e.target.files || []);

    setError("");
    setSuccess("");

    if (images.length + selectedFiles.length > 3) {
      setError("You can upload a maximum of 3 images.");
      e.target.value = "";
      return;
    }

    const invalidFile = selectedFiles.find(
      (file) =>
        !["image/jpeg", "image/png", "image/webp"].includes(file.type)
    );

    if (invalidFile) {
      setError("Only JPG, PNG and WEBP images are allowed.");
      e.target.value = "";
      return;
    }

    const oversizedFile = selectedFiles.find(
      (file) => file.size > 5 * 1024 * 1024
    );

    if (oversizedFile) {
      setError("Each image must be smaller than 5MB.");
      e.target.value = "";
      return;
    }

    const newImages = selectedFiles.map((file) => ({
      file,
      preview: URL.createObjectURL(file),
    }));

    setImages((prev) => [...prev, ...newImages]);

    e.target.value = "";
  };

  // Remove image
  const removeImage = (index: number) => {
    setImages((prev) => {
      URL.revokeObjectURL(prev[index].preview);
      return prev.filter((_, i) => i !== index);
    });
  };

  // Submit product
  const handleSubmit = async (
    e: React.FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (!name.trim() || !description.trim()) {
      setError("Please fill in all required fields.");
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

    if (
      !["normal", "embroidery", "sublimation"].includes(
        customizationMethod
      )
    ) {
      setError("Please select a valid customization method.");
      return;
    }

    if (!["full-sleeve", "half-sleeve", "five-sleeve"].includes(sleeveVariant)) {
      setError("Please select a valid sleeve variant.");
      return;
    }

    if (images.length < 1 || images.length > 3) {
      setError("Please select between 1 and 3 images.");
      return;
    }

    const user = auth.currentUser;

    if (!user) {
      router.replace("/adminLogin");
      return;
    }

    try {
      setLoading(true);

      const token = await user.getIdToken();

      const formData = new FormData();

      formData.append("name", name.trim());
      formData.append("price", String(numericPrice));
      formData.append("description", description.trim());

      // Customization method
      formData.append("customizationMethod", customizationMethod);
      formData.append("sleeveVariant", sleeveVariant);

      images.forEach(({ file }) => {
        formData.append("images", file);
      });

      const response = await fetch("/api/adminAddProducts", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to add product.");
      }

      setSuccess("Product added successfully!");

      // Reset form
      setName("");
      setPrice("");
      setDescription("");
      setCustomizationMethod("normal");
      setSleeveVariant("full-sleeve");
      setImages([]);

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  };

  if (authLoading) {
    return <Loading />;
  }

  return (
    <main className="min-h-screen bg-black text-white px-4 py-8 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">

        {/* Header */}
        <header className="mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <p className="text-yellow-400 text-xs font-bold tracking-[0.3em] uppercase mb-2">
              STREET 11 STORE
            </p>

            <h1 className="text-3xl sm:text-4xl font-black tracking-tight">
              Add New <span className="text-yellow-400">Product</span>
            </h1>

            <p className="text-gray-400 text-sm mt-2">
              Add product details and upload product images.
            </p>
          </div>

          <button
            type="button"
            onClick={() => router.push("/admin")}
            className="border border-gray-700 hover:border-yellow-400 px-5 py-2.5 rounded-xl text-sm font-semibold transition"
          >
            Back to Dashboard
          </button>
        </header>

        {/* Form */}
        <form
          onSubmit={handleSubmit}
          className="bg-[#111111] border border-[#292929] rounded-2xl p-5 sm:p-8 shadow-2xl space-y-7"
        >

          {/* Notifications */}
          {error && (
            <div className="bg-red-500/10 border border-red-500/30 text-red-400 rounded-xl p-4 text-sm">
              {error}
            </div>
          )}

          {success && (
            <div className="bg-green-500/10 border border-green-500/30 text-green-400 rounded-xl p-4 text-sm">
              {success}
            </div>
          )}

          {/* Product Information */}
          <section className="space-y-5">
            <h2 className="text-lg font-bold border-b border-gray-800 pb-3">
              Product Information
            </h2>

            {/* Name */}
            <div>
              <label className="block text-sm font-semibold mb-2">
                Product Name <span className="text-yellow-400">*</span>
              </label>

              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter product name"
                maxLength={100}
                required
                className="w-full bg-black border border-gray-700 rounded-xl px-4 py-3 outline-none focus:border-yellow-400 transition placeholder:text-gray-600"
              />
            </div>

            {/* Price */}
            <div>
              <label className="block text-sm font-semibold mb-2">
                Price (INR) <span className="text-yellow-400">*</span>
              </label>

              <div className="relative">
                <span className="absolute left-4 top-3 text-yellow-400 font-bold">
                  ₹
                </span>

                <input
                  type="number"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="Enter price"
                  min="0.01"
                  step="0.01"
                  required
                  className="w-full bg-black border border-gray-700 rounded-xl pl-9 pr-4 py-3 outline-none focus:border-yellow-400 transition placeholder:text-gray-600"
                />
              </div>
            </div>

            {/* Customization Method */}
           <div className="w-full">
  <label
    htmlFor="customization-method"
    className="block text-xs sm:text-sm md:text-base font-semibold mb-1.5 sm:mb-2 text-gray-200"
  >
    Customization Method <span className="text-yellow-400">*</span>
  </label>

  <div className="relative">
    <select
      id="customization-method"
      value={customizationMethod}
      onChange={(e) =>
        setCustomizationMethod(e.target.value as CustomizationMethod)
      }
      required
      className="w-full appearance-none bg-black text-white text-sm sm:text-base border border-gray-700 rounded-lg sm:rounded-xl px-3 py-2.5 sm:px-4 sm:py-3 pr-10 outline-none focus:border-yellow-400 focus:ring-1 focus:ring-yellow-400 transition duration-200 cursor-pointer"
    >
      <option value="normal" className="bg-black text-white">
        Normal
      </option>
      <option value="embroidery" className="bg-black text-white">
        Embroidery
      </option>
      <option value="sublimation" className="bg-black text-white">
        Sublimation
      </option>
    </select>

    {/* Custom responsive dropdown arrow */}
    <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 sm:px-4 text-gray-400">
      <svg
        className="h-4 w-4 sm:h-5 sm:w-5"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M19 9l-7 7-7-7"
        />
      </svg>
    </div>
  </div>

  <p className="text-[11px] sm:text-xs text-gray-400 mt-1.5 sm:mt-2 leading-relaxed">
    Select the customization method available for this product.
  </p>
</div>

            {/* Sleeve Variant */}
            <div className="w-full">
              <label
                htmlFor="sleeve-variant"
                className="block text-xs sm:text-sm md:text-base font-semibold mb-1.5 sm:mb-2 text-gray-200"
              >
                Sleeve Variant <span className="text-yellow-400">*</span>
              </label>

              <div className="relative">
                <select
                  id="sleeve-variant"
                  value={sleeveVariant}
                  onChange={(e) =>
                    setSleeveVariant(e.target.value as SleeveVariant)
                  }
                  required
                  className="w-full appearance-none bg-black text-white text-sm sm:text-base border border-gray-700 rounded-lg sm:rounded-xl px-3 py-2.5 sm:px-4 sm:py-3 pr-10 outline-none focus:border-yellow-400 focus:ring-1 focus:ring-yellow-400 transition duration-200 cursor-pointer"
                >
                  <option value="full-sleeve" className="bg-black text-white">Full Sleeve</option>
                  <option value="half-sleeve" className="bg-black text-white">Half Sleeve</option>
                  <option value="five-sleeve" className="bg-black text-white">Five Sleeve</option>
                </select>

                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 sm:px-4 text-gray-400">
                  <svg
                    className="h-4 w-4 sm:h-5 sm:w-5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M19 9l-7 7-7-7"
                    />
                  </svg>
                </div>
              </div>

              <p className="text-[11px] sm:text-xs text-gray-400 mt-1.5 sm:mt-2 leading-relaxed">
                Select the sleeve style available for this product.
              </p>
            </div>

            {/* Description */}
            <div>
              <label className="block text-sm font-semibold mb-2">
                Description <span className="text-yellow-400">*</span>
              </label>

              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe your product..."
                rows={5}
                maxLength={2000}
                required
                className="w-full bg-black border border-gray-700 rounded-xl px-4 py-3 outline-none focus:border-yellow-400 transition resize-none placeholder:text-gray-600"
              />

              <p className="text-xs text-gray-500 text-right mt-1">
                {description.length}/2000
              </p>
            </div>
          </section>

          {/* Image Upload */}
          <section className="space-y-5">
            <div className="flex justify-between items-center border-b border-gray-800 pb-3">
              <h2 className="text-lg font-bold">
                Product Images
              </h2>

              <span className="text-xs text-yellow-400 font-semibold">
                Required: 1–3 images
              </span>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              onChange={handleImageChange}
              className="hidden"
            />

            {/* Upload area */}
            {images.length < 3 && (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full min-h-44 border-2 border-dashed border-gray-700 hover:border-yellow-400 rounded-2xl flex flex-col items-center justify-center gap-3 transition bg-black/50"
              >
                <div className="w-12 h-12 rounded-full bg-yellow-400/10 flex items-center justify-center text-yellow-400 text-2xl">
                  +
                </div>

                <div className="text-center">
                  <p className="font-semibold text-white">
                    Click to upload images
                  </p>

                  <p className="text-xs text-gray-500 mt-2">
                    PNG, JPG, WEBP • Maximum 5MB per image
                  </p>

                  <p className="text-xs text-yellow-400 mt-2">
                    {images.length}/3 images selected
                  </p>
                </div>
              </button>
            )}

            {/* Image previews */}
            {images.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                {images.map((image, index) => (
                  <div
                    key={image.preview}
                    className="relative group rounded-xl overflow-hidden border border-gray-700 aspect-square"
                  >
                    <img
                      src={image.preview}
                      alt={`Product preview ${index + 1}`}
                      className="w-full h-full object-cover"
                    />

                    <div className="absolute top-2 left-2 bg-black/80 text-yellow-400 text-xs px-2 py-1 rounded-md">
                      Image {index + 1}
                    </div>

                    <button
                      type="button"
                      onClick={() => removeImage(index)}
                      aria-label={`Remove image ${index + 1}`}
                      className="absolute top-2 right-2 bg-red-600 hover:bg-red-700 text-white rounded-full w-8 h-8 flex items-center justify-center font-bold"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}

            <p className="text-xs text-gray-500">
              At least one image is required. You can select up to three images.
            </p>
          </section>

          {/* Submit */}
          <div className="pt-4 border-t border-gray-800">
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-yellow-400 hover:bg-yellow-300 disabled:opacity-50 disabled:cursor-not-allowed text-black font-black rounded-xl py-4 transition flex items-center justify-center gap-3"
            >
              {loading ? (
                <>
                  <span className="w-5 h-5 border-2 border-black border-t-transparent rounded-full animate-spin" />
                  Uploading Product...
                </>
              ) : (
                "ADD PRODUCT"
              )}
            </button>
          </div>
        </form>

        <footer className="text-center text-xs text-gray-600 mt-8">
          © {new Date().getFullYear()} STREET 11 STORE. ALL RIGHTS RESERVED.
        </footer>
      </div>
    </main>
  );
}

