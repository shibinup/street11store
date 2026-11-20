import { NextRequest, NextResponse } from "next/server";
import { adminAuth, adminDb } from "@/app/lib/firebaseAdmin";



export async function GET(req: NextRequest) {
  // 1. Read Bearer token
  const header = req.headers.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;

  if (!token) {
    return NextResponse.json({ error: "Missing token" }, { status: 401 });
  }

  // 2. Verify token
  let claims;
  try {
    claims = await adminAuth.verifyIdToken(token);
  } catch {
    return NextResponse.json({ error: "Invalid or expired token" }, { status: 401 });
  }
  console.log("shibuuuu claim.admin===",claims.admin)
  // 3. Check admin custom claim
  if (claims.admin !== true) {

    return NextResponse.json({ error: "Forbidden: admin only" }, { status: 403 });
  }
 
  // 4. Count documents (server-side aggregation, doesn't download docs)
  try {
    const [productsSnap, ordersSnap] = await Promise.all([
      adminDb.collection("products").count().get(),
      adminDb.collection("orders").count().get(),
    ]);

    return NextResponse.json({
      products: productsSnap.data().count,
      orders: ordersSnap.data().count,
    });
  } catch (err) {
    
    return NextResponse.json({ error: "Failed to fetch stats" }, { status: 500 });
  }
}