import { NextRequest, NextResponse } from "next/server";
import { adminAuth } from "@/app/lib/firebaseAdmin";
import {
  addToUserCart,
  clearUserCart,
  getProductsMapByIds,
  getUserCartItems,
  setUserCartItemQuantity,
} from "@/app/lib/cartServer";
import { getProductById } from "@/app/lib/shopProductsServer";
import {
  sanitizeCartItemsMap,
  sanitizeCartQuantity,
  sanitizeProductId,
  type CartItemsMap,
} from "@/app/types/cart";

function privateJson(data: unknown, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: {
      "Cache-Control": "private, no-store, max-age=0",
      Vary: "Authorization",
    },
  });
}

async function verifySignedInUser(
  req: NextRequest
): Promise<
  | { ok: true; uid: string }
  | { ok: false; status: number; error: string }
> {
  const authHeader = req.headers.get("authorization") ?? "";
  const token = authHeader.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : "";

  if (!token) {
    return {
      ok: false,
      status: 401,
      error: "Authentication required.",
    };
  }

  try {
    const decoded = await adminAuth.verifyIdToken(token);
    return { ok: true, uid: decoded.uid };
  } catch {
    return {
      ok: false,
      status: 401,
      error: "Invalid or expired authentication token.",
    };
  }
}

/**
 * GET /api/cart
 * Reads the signed-in user's `users/{uid}/cart/current` document (1 Firestore read)
 * and resolves product details from Next.js `unstable_cache` (0 extra reads on cache hit).
 */
export async function GET(req: NextRequest) {
  try {
    const authResult = await verifySignedInUser(req);
    if (!authResult.ok) {
      return privateJson(
        { success: false, error: authResult.error, items: {} },
        authResult.status
      );
    }

    const items = await getUserCartItems(authResult.uid);
    const productIds = Object.keys(items);
    const products =
      productIds.length > 0 ? await getProductsMapByIds(productIds) : {};

    return privateJson({
      success: true,
      items,
      products,
    });
  } catch (error) {
    console.error("CART_GET_ERROR:", error);
    return privateJson(
      { success: false, error: "Failed to load cart.", items: {} },
      500
    );
  }
}

/**
 * POST /api/cart
 * Adds { productId, quantity } or batch { items } to `users/{uid}/cart/current`.
 * Creates the `cart` subcollection and `current` document automatically if missing.
 * Performs 0 Firestore cart reads and 1 write (unless `returnCart` is requested for login merge).
 */
export async function POST(req: NextRequest) {
  try {
    const authResult = await verifySignedInUser(req);
    if (!authResult.ok) {
      return privateJson(
        { success: false, error: authResult.error },
        authResult.status
      );
    }

    const body = (await req.json().catch(() => null)) as
      | {
          productId?: unknown;
          quantity?: unknown;
          items?: unknown;
          returnCart?: unknown;
        }
      | null;

    if (!body || typeof body !== "object") {
      return privateJson(
        { success: false, error: "Invalid request payload." },
        400
      );
    }

    let itemsToAdd: CartItemsMap = {};

    if (body.items && typeof body.items === "object") {
      itemsToAdd = sanitizeCartItemsMap(body.items);
    } else {
      const productId = sanitizeProductId(body.productId);
      const quantity = sanitizeCartQuantity(body.quantity ?? 1);
      if (!productId || quantity <= 0) {
        return privateJson(
          { success: false, error: "Valid productId and positive quantity are required." },
          400
        );
      }

      // Verify product exists via cached lookup (0 Firestore reads on cache hit)
      const product = await getProductById(productId);
      if (!product) {
        return privateJson(
          { success: false, error: "Product not found." },
          404
        );
      }

      itemsToAdd = { [productId]: quantity };
    }

    if (Object.keys(itemsToAdd).length === 0) {
      return privateJson(
        { success: false, error: "No valid cart items provided." },
        400
      );
    }

    const added = await addToUserCart(authResult.uid, itemsToAdd);

    if (body.returnCart === true) {
      const items = await getUserCartItems(authResult.uid);
      const productIds = Object.keys(items);
      const products =
        productIds.length > 0 ? await getProductsMapByIds(productIds) : {};
      return privateJson({
        success: true,
        added,
        items,
        products,
      });
    }

    return privateJson({
      success: true,
      added,
    });
  } catch (error) {
    console.error("CART_POST_ERROR:", error);
    return privateJson(
      { success: false, error: "Failed to add item to cart." },
      500
    );
  }
}

/**
 * PATCH /api/cart
 * Sets exact quantity for `{ productId, quantity }` (0 removes the product key).
 * Performs 0 Firestore reads and 1 write.
 */
export async function PATCH(req: NextRequest) {
  try {
    const authResult = await verifySignedInUser(req);
    if (!authResult.ok) {
      return privateJson(
        { success: false, error: authResult.error },
        authResult.status
      );
    }

    const body = (await req.json().catch(() => null)) as
      | { productId?: unknown; quantity?: unknown }
      | null;

    if (!body || typeof body !== "object") {
      return privateJson(
        { success: false, error: "Invalid request payload." },
        400
      );
    }

    const productId = sanitizeProductId(body.productId);
    if (!productId) {
      return privateJson(
        { success: false, error: "Valid productId is required." },
        400
      );
    }

    const rawQty =
      typeof body.quantity === "number"
        ? body.quantity
        : typeof body.quantity === "string"
          ? Number(body.quantity.trim())
          : Number.NaN;

    if (!Number.isFinite(rawQty)) {
      return privateJson(
        { success: false, error: "Valid quantity is required." },
        400
      );
    }

    const result = await setUserCartItemQuantity(
      authResult.uid,
      productId,
      rawQty
    );

    if (!result) {
      return privateJson(
        { success: false, error: "Invalid productId." },
        400
      );
    }

    return privateJson({
      success: true,
      productId: result.productId,
      quantity: result.quantity,
    });
  } catch (error) {
    console.error("CART_PATCH_ERROR:", error);
    return privateJson(
      { success: false, error: "Failed to update cart item." },
      500
    );
  }
}

/**
 * DELETE /api/cart
 * Removes `?productId=...` from `items` or clears the entire cart when omitted.
 * Performs 0 Firestore reads and 1 write.
 */
export async function DELETE(req: NextRequest) {
  try {
    const authResult = await verifySignedInUser(req);
    if (!authResult.ok) {
      return privateJson(
        { success: false, error: authResult.error },
        authResult.status
      );
    }

    const rawProductId = req.nextUrl.searchParams.get("productId");

    if (rawProductId !== null) {
      const productId = sanitizeProductId(rawProductId);
      if (!productId) {
        return privateJson(
          { success: false, error: "Valid productId is required." },
          400
        );
      }

      await setUserCartItemQuantity(authResult.uid, productId, 0);
      return privateJson({
        success: true,
        removedProductId: productId,
      });
    }

    await clearUserCart(authResult.uid);
    return privateJson({
      success: true,
      cleared: true,
    });
  } catch (error) {
    console.error("CART_DELETE_ERROR:", error);
    return privateJson(
      { success: false, error: "Failed to remove cart item." },
      500
    );
  }
}
