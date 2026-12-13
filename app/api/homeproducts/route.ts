import { NextResponse } from "next/server";
import { unstable_cache } from "next/cache";
import { adminDb } from "@/app/lib/firebaseAdmin";
import { normalizeProductSection } from "@/app/types/shop";

export interface PublicProduct {
  id: string;
  name: string;
  price: number;
  currency?: string;
  category?: string;
  section?: string;
  customizationMethod?: string;
  sleeveVariant?: string;
  description?: string;
  images?: string[];
  imageUrl?: string;
  createdAt?: string;
}

function normalizeDate(val: unknown): string {
  if (!val) return new Date().toISOString();
  if (typeof val === "string") return val;
  if (typeof val === "number") return new Date(val).toISOString();
  if (typeof val === "object" && val !== null) {
    const obj = val as { toDate?: () => Date; _seconds?: number; seconds?: number };
    if (typeof obj.toDate === "function") {
      try {
        return obj.toDate().toISOString();
      } catch {
        return new Date().toISOString();
      }
    }
    const secs = obj._seconds ?? obj.seconds;
    if (typeof secs === "number") {
      return new Date(secs * 1000).toISOString();
    }
  }
  return new Date().toISOString();
}

// 3 hours = 3 * 60 * 60 = 10800 seconds
const THREE_HOURS_IN_SECONDS = 10800;

const getCachedProducts = unstable_cache(
  async (limit: number): Promise<PublicProduct[]> => {
    const collectionRef = adminDb.collection("products");

    let snapshot;
    try {
      snapshot = await collectionRef.orderBy("createdAt", "desc").limit(limit).get();
    } catch {
      // Fallback if index on createdAt is still building
      snapshot = await collectionRef.limit(limit).get();
    }

    return snapshot.docs.map((doc) => {
      const data = doc.data();
      const images: string[] = Array.isArray(data.images)
        ? data.images
        : data.imageUrl
        ? [data.imageUrl]
        : [];

      const section = normalizeProductSection(data.section);
      const defaultCategory =
        section === "kids"
          ? "Kids Section"
          : section === "imported"
            ? "Imported Kits"
            : "Football Kits";

      return {
        id: doc.id,
        name: data.name || "Matchday Jersey",
        price: typeof data.price === "number" ? data.price : parseFloat(data.price) || 999,
        currency: data.currency || "INR",
        category: data.category || defaultCategory,
        section,
        customizationMethod: data.customizationMethod || "normal",
        sleeveVariant: data.sleeveVariant ? String(data.sleeveVariant) : undefined,
        description: data.description || "High-performance breathable matchday football kit.",
        images: images.length > 0 ? images : [data.imageUrl || "/hero.png"],
        imageUrl: data.imageUrl || images[0] || "/hero.png",
        createdAt: normalizeDate(data.createdAt || data.timestamp),
      };
    });
  },
  ["public-products-3hr-cache"],
  {
    revalidate: THREE_HOURS_IN_SECONDS,
    tags: ["homeproducts"],
  }
);

export async function GET() {
  try {
    const limit = 10;
    const products = await getCachedProducts(limit);

    return NextResponse.json(
      {
        success: true,
        count: products.length,
        products,
      },
      {
        headers: {
          "Cache-Control": `public, s-maxage=${THREE_HOURS_IN_SECONDS}, stale-while-revalidate=600`,
        },
      }
    );
  } catch (error) {
    console.error("Public products fetch error:", error);
    return NextResponse.json(
      {
        success: false,
        message: "Failed to fetch products from database.",
        products: [],
      },
      { status: 500 }
    );
  }
}
