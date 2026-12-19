import { NextRequest } from "next/server";
import { privateAdminJson, verifyAdminRequest } from "@/app/lib/adminAuthServer";
import { adminDb } from "@/app/lib/firebaseAdmin";

export async function GET(req: NextRequest) {
  const auth = await verifyAdminRequest(req);
  if (!auth.ok) {
    return auth.response;
  }

  // Count documents (server-side aggregation, doesn't download docs)
  try {
    const [productsSnap, ordersSnap, offersSnap, activeOffersSnap] =
      await Promise.all([
        adminDb.collection("products").count().get(),
        adminDb
          .collection("orders")
          .where("fulfillmentStatus", "in", ["confirmed", "processing"])
          .count()
          .get(),
        adminDb.collection("offers").count().get(),
        adminDb
          .collection("offers")
          .where("isActive", "==", true)
          .count()
          .get(),
      ]);

    return privateAdminJson({
      products: productsSnap.data().count,
      orders: ordersSnap.data().count,
      offers: offersSnap.data().count,
      activeOffers: activeOffersSnap.data().count,
    });
  } catch {
    return privateAdminJson({ error: "Failed to fetch stats" }, 500);
  }
}