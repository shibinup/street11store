import "server-only";

import { FieldValue } from "firebase-admin/firestore";
import { adminDb } from "@/app/lib/firebaseAdmin";
import { getProductById } from "@/app/lib/shopProductsServer";
import {
  MAX_CART_UNIQUE_ITEMS,
  makeCartItemKey,
  parseCartItemKey,
  sanitizeCartItemsMap,
  sanitizeCartQuantity,
  sanitizeProductId,
  type CartItemsMap,
} from "@/app/types/cart";
import { sanitizeOrderSize, type ProductSize } from "@/app/types/order";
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
 * Increments/adds `{ productId, size, quantity }` entries inside `users/{uid}/cart/current`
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

  const mergeMap: Record<string, unknown> = {};
  for (const [itemKey, entry] of entries) {
    mergeMap[itemKey] = {
      productId: entry.productId,
      size: entry.size,
      quantity: FieldValue.increment(entry.quantity),
    };
  }

  await getUserCartDocRef(uid).set(
    {
      items: mergeMap,
      updatedAt: FieldValue.serverTimestamp(),
    },
    { merge: true }
  );

  return sanitized;
}

/**
 * Sets an exact quantity for `itemKey` (or `productId` + optional `size`) inside
 * `users/{uid}/cart/current`. When `quantity <= 0`, deletes that key with 0 Firestore reads.
 */
export async function setUserCartItemQuantity(
  uid: string,
  rawItemKeyOrProductId: string,
  rawQuantity: number,
  rawSize?: unknown
): Promise<{
  itemKey: string;
  productId: string;
  size: ProductSize | null;
  quantity: number;
} | null> {
  const parsed = parseCartItemKey(rawItemKeyOrProductId);
  if (!parsed) return null;

  const explicitSize = sanitizeOrderSize(rawSize);
  const size = explicitSize ?? parsed.size;
  const itemKey = makeCartItemKey(parsed.productId, size);
  const quantity = sanitizeCartQuantity(rawQuantity, { allowZero: true });
  const cartRef = getUserCartDocRef(uid);

  if (quantity <= 0) {
    await cartRef.set(
      {
        items: {
          [itemKey]: FieldValue.delete(),
        },
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true }
    );
    return { itemKey, productId: parsed.productId, size, quantity: 0 };
  }

  await cartRef.set(
    {
      items: {
        [itemKey]: {
          productId: parsed.productId,
          size,
          quantity,
        },
      },
      updatedAt: FieldValue.serverTimestamp(),
    },
    { merge: true }
  );

  return { itemKey, productId: parsed.productId, size, quantity };
}

/**
 * Changes the size of an existing cart line item atomically in 0 Firestore reads and 1 write.
 * Deletes `oldItemKey` and increments `newItemKey` so duplicate product+size entries merge cleanly.
 */
export async function changeUserCartItemSize(params: {
  uid: string;
  oldItemKey: string;
  newSize: unknown;
  quantity: number;
}): Promise<{
  oldItemKey: string;
  newItemKey: string;
  productId: string;
  size: ProductSize;
  quantity: number;
} | null> {
  const parsedOld = parseCartItemKey(params.oldItemKey);
  const newSize = sanitizeOrderSize(params.newSize);
  const quantity = sanitizeCartQuantity(params.quantity);

  if (!parsedOld || !newSize || quantity <= 0) {
    return null;
  }

  const oldItemKey = makeCartItemKey(parsedOld.productId, parsedOld.size);
  const newItemKey = makeCartItemKey(parsedOld.productId, newSize);
  const cartRef = getUserCartDocRef(params.uid);

  if (oldItemKey === newItemKey) {
    await cartRef.set(
      {
        items: {
          [newItemKey]: {
            productId: parsedOld.productId,
            size: newSize,
            quantity,
          },
        },
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true }
    );
    return {
      oldItemKey,
      newItemKey,
      productId: parsedOld.productId,
      size: newSize,
      quantity,
    };
  }

  await cartRef.set(
    {
      items: {
        [oldItemKey]: FieldValue.delete(),
        [newItemKey]: {
          productId: parsedOld.productId,
          size: newSize,
          quantity: FieldValue.increment(quantity),
        },
      },
      updatedAt: FieldValue.serverTimestamp(),
    },
    { merge: true }
  );

  return {
    oldItemKey,
    newItemKey,
    productId: parsedOld.productId,
    size: newSize,
    quantity,
  };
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
