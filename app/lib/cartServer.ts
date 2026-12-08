import "server-only";

import { FieldValue } from "firebase-admin/firestore";
import { adminDb } from "@/app/lib/firebaseAdmin";
import { getProductById } from "@/app/lib/shopProductsServer";
import {
  MAX_CART_UNIQUE_ITEMS,
  sanitizeCartItemsMap,
  sanitizeCartQuantity,
  sanitizeProductId,
  type CartItemsMap,
} from "@/app/types/cart";
import type { ShopProduct } from "@/app/types/shop";

const USERS_COLLECTION = "users";
const CART_SUBCOLLECTION = "cart";
const CURRENT_CART_DOC = "current";

function getUserCartDocRef(uid: string) {
  return adminDb
    .collection(USERS_COLLECTION)
    .doc(uid)
    .collection(CART_SUBCOLLECTION)
    .doc(CURRENT_CART_DOC);
}

/**
 * Reads only the single `users/{uid}/cart/current` document (max 1 Firestore read).
 * Returns `{}` if the subcollection or document does not exist yet.
 */
export async function getUserCartItems(uid: string): Promise<CartItemsMap> {
  const snap = await getUserCartDocRef(uid).get();
  if (!snap.exists) {
    return {};
  }

  const data = snap.data();
  return sanitizeCartItemsMap(data?.items);
}

/**
 * Resolves product details for the provided IDs using the per-product
 * Next.js `unstable_cache` (`getProductById`), avoiding redundant Firestore reads.
 */
export async function getProductsMapByIds(
  productIds: string[]
): Promise<Record<string, ShopProduct | null>> {
  const uniqueIds: string[] = [];
  const seen = new Set<string>();

  for (const rawId of productIds) {
    if (uniqueIds.length >= MAX_CART_UNIQUE_ITEMS) break;
    const cleanId = sanitizeProductId(rawId);
    if (cleanId && !seen.has(cleanId)) {
      seen.add(cleanId);
      uniqueIds.push(cleanId);
    }
  }

  if (uniqueIds.length === 0) {
    return {};
  }

  const resolved = await Promise.all(
    uniqueIds.map(async (id) => {
      try {
        const product = await getProductById(id);
        return [id, product] as const;
      } catch (error) {
        console.error(`CART_PRODUCT_LOOKUP_ERROR (${id}):`, error);
        return [id, null] as const;
      }
    })
  );

  return Object.fromEntries(resolved);
}

/**
 * Increments/adds `productId: quantity` entries inside `users/{uid}/cart/current`
 * under `items` using `set(..., { merge: true })` and `FieldValue.increment`.
 *
 * Automatically creates the `cart` subcollection and `current` document if missing,
 * using 0 Firestore reads and 1 Firestore write.
 */
export async function addToUserCart(
  uid: string,
  itemsToAdd: CartItemsMap
): Promise<CartItemsMap> {
  const sanitized = sanitizeCartItemsMap(itemsToAdd);
  const entries = Object.entries(sanitized);

  if (entries.length === 0) {
    return {};
  }

  const incrementMap: Record<string, FieldValue> = {};
  for (const [productId, quantity] of entries) {
    incrementMap[productId] = FieldValue.increment(quantity);
  }

  await getUserCartDocRef(uid).set(
    {
      items: incrementMap,
      updatedAt: FieldValue.serverTimestamp(),
    },
    { merge: true }
  );

  return sanitized;
}

/**
 * Sets an exact quantity for `productId` inside `users/{uid}/cart/current`.
 * When `quantity <= 0`, deletes that product key from `items` with 0 Firestore reads.
 */
export async function setUserCartItemQuantity(
  uid: string,
  rawProductId: string,
  rawQuantity: number
): Promise<{ productId: string; quantity: number } | null> {
  const productId = sanitizeProductId(rawProductId);
  if (!productId) return null;

  const quantity = sanitizeCartQuantity(rawQuantity, { allowZero: true });
  const cartRef = getUserCartDocRef(uid);

  if (quantity <= 0) {
    await cartRef.set(
      {
        items: {
          [productId]: FieldValue.delete(),
        },
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true }
    );
    return { productId, quantity: 0 };
  }

  await cartRef.set(
    {
      items: {
        [productId]: quantity,
      },
      updatedAt: FieldValue.serverTimestamp(),
    },
    { merge: true }
  );

  return { productId, quantity };
}

/**
 * Clears all items in `users/{uid}/cart/current` with 0 Firestore reads and 1 write.
 */
export async function clearUserCart(uid: string): Promise<void> {
  await getUserCartDocRef(uid).set(
    {
      items: {},
      updatedAt: FieldValue.serverTimestamp(),
    },
    { merge: true }
  );
}
