import { NextRequest, NextResponse } from "next/server";
import { adminDb } from "@/app/lib/firebaseAdmin";

export interface PublicProduct {
  id: string;
  name: string;
  price: number;
  currency?: string;
  category?: string;
  customizationMethod?: "normal" | "embroidery" | "sublimation" | string;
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

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const limitParam = parseInt(searchParams.get("limit") || "10", 10);
    const limit = isNaN(limitParam) || limitParam <= 0 ? 10 : Math.min(limitParam, 50);

    const collectionRef = adminDb.collection("products");

    let snapshot;
    try {
      snapshot = await collectionRef.orderBy("createdAt", "desc").limit(limit).get();
    } catch {
      // Fallback if index on createdAt is still building
      snapshot = await collectionRef.limit(limit).get();
    }

    const products: PublicProduct[] = snapshot.docs.map((doc) => {
      const data = doc.data();
      const images: string[] = Array.isArray(data.images)
        ? data.images
        : data.imageUrl
        ? [data.imageUrl]
        : [];

      return {
        id: doc.id,
        name: data.name || "Matchday Jersey",
        price: typeof data.price === "number" ? data.price : parseFloat(data.price) || 999,
        currency: data.currency || "INR",
        category: data.category || "Football Kits",
        customizationMethod: data.customizationMethod || "normal",
        description: data.description || "High-performance breathable matchday football kit.",
        images: images.length > 0 ? images : [data.imageUrl || "/images/placeholder-kit.jpg"],
        imageUrl: data.imageUrl || (images[0] ?? ""),
        createdAt: normalizeDate(data.createdAt || data.timestamp),
      };
    });

    return NextResponse.json({
      success: true,
      count: products.length,
      products,
    });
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
