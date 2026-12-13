import { NextRequest, NextResponse } from "next/server";
import { adminAuth } from "@/app/lib/firebaseAdmin";
import {
  addToUserCart,
  changeUserCartItemSize,
  clearUserCart,
  getProductsMapByIds,
  getUserCartItems,
  setUserCartItemQuantity,
} from "@/app/lib/cartServer";
import { getProductById } from "@/app/lib/shopProductsServer";
import {
  makeCartItemKey,
  sanitizeCartItemKey,
  sanitizeCartItemsMap,
  sanitizeCartQuantity,
  sanitizeProductId,
  type CartItemsMap,
} from "@/app/types/cart";
import {
  isValidSizeForSection,
  sanitizeOrderSize,
} from "@/app/types/order";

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
    const productIds = Array.from(
      new Set(Object.values(items).map((entry) => entry.productId))
    );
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
          size?: unknown;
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
      const size = sanitizeOrderSize(body.size);
      if (!productId || quantity <= 0 || !size) {
        return privateJson(
          {
            success: false,
            error: "Valid productId, size, and positive quantity are required.",
          },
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

      if (!isValidSizeForSection(size, product.section)) {
        return privateJson(
          {
            success: false,
            error: "Selected size is not valid for this product.",
          },
          400
        );
      }

      const itemKey = makeCartItemKey(productId, size);
      itemsToAdd = { [itemKey]: { productId, size, quantity } };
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
      const productIds = Array.from(
        new Set(Object.values(items).map((entry) => entry.productId))
      );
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
 * Supports:
 * - Setting exact quantity for `{ itemKey, quantity }` (or `{ productId, size, quantity }`)
 * - Changing size for `{ oldItemKey, newSize, quantity }`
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
      | {
          itemKey?: unknown;
          oldItemKey?: unknown;
          productId?: unknown;
          size?: unknown;
          newSize?: unknown;
          quantity?: unknown;
        }
      | null;

    if (!body || typeof body !== "object") {
      return privateJson(
        { success: false, error: "Invalid request payload." },
        400
      );
    }

    if (body.oldItemKey !== undefined && body.newSize !== undefined) {
      const oldItemKey = sanitizeCartItemKey(body.oldItemKey);
      const newSize = sanitizeOrderSize(body.newSize);
      const quantity = sanitizeCartQuantity(body.quantity ?? 1);
      if (!oldItemKey || !newSize || quantity <= 0) {
        return privateJson(
          { success: false, error: "Valid itemKey, size, and quantity are required." },
          400
        );
      }

      const colonIdx = oldItemKey.indexOf(":");
      const targetProductId =
        colonIdx === -1 ? oldItemKey : oldItemKey.slice(0, colonIdx);
      const product = await getProductById(targetProductId);
      if (product && !isValidSizeForSection(newSize, product.section)) {
        return privateJson(
          {
            success: false,
            error: "Selected size is not valid for this product.",
          },
          400
        );
      }

      const changed = await changeUserCartItemSize({
        uid: authResult.uid,
        oldItemKey,
        newSize,
        quantity,
      });
      if (!changed) {
        return privateJson(
          { success: false, error: "Invalid cart item size update." },
          400
        );
      }

      return privateJson({
        success: true,
        ...changed,
      });
    }

    const rawTarget = body.itemKey ?? body.productId;
    const itemKey = sanitizeCartItemKey(rawTarget);
    if (!itemKey) {
      return privateJson(
        { success: false, error: "Valid itemKey or productId is required." },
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
      itemKey,
      rawQty,
      body.size
    );

    if (!result) {
      return privateJson(
        { success: false, error: "Invalid cart item key." },
        400
      );
    }

    return privateJson({
      success: true,
      itemKey: result.itemKey,
      productId: result.productId,
      size: result.size,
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
 * Removes `?itemKey=...` (or `?productId=...`) from `items` or clears the entire cart when omitted.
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

    const rawTarget =
      req.nextUrl.searchParams.get("itemKey") ??
      req.nextUrl.searchParams.get("productId");

    if (rawTarget !== null) {
      const itemKey = sanitizeCartItemKey(rawTarget);
      if (!itemKey) {
        return privateJson(
          { success: false, error: "Valid itemKey is required." },
          400
        );
      }

      await setUserCartItemQuantity(authResult.uid, itemKey, 0);
      return privateJson({
        success: true,
        removedItemKey: itemKey,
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
