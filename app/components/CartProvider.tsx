"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/app/components/AuthProvider";
import {
  clearGuestCart,
  GUEST_CART_STORAGE_KEY,
  readGuestCart,
  writeGuestCart,
} from "@/app/lib/cartStorage";
import {
  MAX_CART_ITEM_QTY,
  MAX_CART_UNIQUE_ITEMS,
  makeCartItemKey,
  parseCartItemKey,
  sanitizeCartItemKey,
  sanitizeCartItemsMap,
  sanitizeCartQuantity,
  sanitizeProductId,
  type CartApiResponse,
  type CartItemsMap,
  type CartProductsApiResponse,
} from "@/app/types/cart";
import {
  isValidSizeForSection,
  sanitizeOrderSize,
  type ProductSize,
} from "@/app/types/order";
import type { ShopProduct } from "@/app/types/shop";

interface CartContextValue {
  items: CartItemsMap;
  productsById: Record<string, ShopProduct | null>;
  totalItems: number;
  uniqueCount: number;
  isLoading: boolean;
  isLoadingProducts: boolean;
  isMutating: boolean;
  error: string | null;
  isGuest: boolean;
  addToCart: (
    product: ShopProduct | string,
    quantity?: number,
    size?: ProductSize | string
  ) => Promise<boolean>;
  updateQuantity: (itemKey: string, quantity: number) => Promise<void>;
  updateItemSize: (
    itemKey: string,
    newSize: ProductSize | string
  ) => Promise<void>;
  removeItem: (itemKey: string) => Promise<void>;
  clearCart: (options?: { skipRemote?: boolean }) => Promise<void>;
  ensureProductsLoaded: () => Promise<void>;
  refreshCart: () => Promise<void>;
  clearError: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

function getUserCartQueryKey(uid: string) {
  return ["user-cart", uid] as const;
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const { user, loading: authLoading } = useAuth();
  const queryClient = useQueryClient();

  const [guestItems, setGuestItems] = useState<CartItemsMap>({});
  const [guestHydrated, setGuestHydrated] = useState(false);
  const [productsById, setProductsById] = useState<
    Record<string, ShopProduct | null>
  >({});
  const [isLoadingProducts, setIsLoadingProducts] = useState(false);
  const [pendingMutations, setPendingMutations] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const productsByIdRef = useRef(productsById);
  useEffect(() => {
    productsByIdRef.current = productsById;
  }, [productsById]);

  const inflightProductFetchRef = useRef<Set<string>>(new Set());
  const qtyDebounceRef = useRef<
    Map<string, { timer: ReturnType<typeof setTimeout>; flush: () => void }>
  >(new Map());

  const prevUidRef = useRef<string | null>(null);

  const mergeProductsIntoCache = useCallback(
    (incoming?: Record<string, ShopProduct | null>) => {
      if (!incoming) return;
      const entries = Object.entries(incoming);
      if (entries.length === 0) return;

      setProductsById((prev) => {
        let changed = false;
        const next = { ...prev };
        for (const [id, prod] of entries) {
          if (next[id] !== prod) {
            next[id] = prod;
            changed = true;
          }
        }
        return changed ? next : prev;
      });
    },
    []
  );

  // Hydrate guest cart once auth finishes loading and no user is signed in
  useEffect(() => {
    if (authLoading) return;

    let cancelled = false;
    Promise.resolve().then(() => {
      if (cancelled) return;
      if (!user) {
        if (prevUidRef.current) {
          queryClient.removeQueries({
            queryKey: ["user-cart", prevUidRef.current],
          });
          prevUidRef.current = null;
        }
        setGuestItems(readGuestCart());
        setGuestHydrated(true);
      } else {
        prevUidRef.current = user.uid;
        setGuestHydrated(true);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [authLoading, user, queryClient]);

  // Cross-tab guest cart synchronization via localStorage events (0 Firebase reads)
  useEffect(() => {
    if (typeof window === "undefined") return;

    const handleStorage = (event: StorageEvent) => {
      if (event.key === GUEST_CART_STORAGE_KEY && !user) {
        setGuestItems(readGuestCart());
      }
    };

    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, [user]);

  // Signed-in user cart query (cached for 5 min so page transitions cost 0 extra reads)
  const userCartQuery = useQuery<CartItemsMap, Error>({
    queryKey: user ? getUserCartQueryKey(user.uid) : ["user-cart", "anonymous"],
    enabled: !authLoading && Boolean(user),
    staleTime: 5 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
    refetchOnWindowFocus: false,
    refetchOnMount: false,
    queryFn: async () => {
      if (!user) return {};

      const idToken = await user.getIdToken();
      const guestSnapshot = readGuestCart();
      const hasGuestItems = Object.keys(guestSnapshot).length > 0;

      if (hasGuestItems) {
        const mergeRes = await fetch("/api/cart", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${idToken}`,
          },
          body: JSON.stringify({
            items: guestSnapshot,
            returnCart: true,
          }),
        });

        const mergeBody = (await mergeRes
          .json()
          .catch(() => null)) as CartApiResponse | null;

        if (!mergeRes.ok || !mergeBody?.success) {
          throw new Error(mergeBody?.error || "Failed to sync guest cart.");
        }

        clearGuestCart();
        setGuestItems({});
        mergeProductsIntoCache(mergeBody.products);
        return sanitizeCartItemsMap(mergeBody.items);
      }

      const res = await fetch("/api/cart", {
        method: "GET",
        headers: {
          Authorization: `Bearer ${idToken}`,
        },
        cache: "no-store",
      });

      const body = (await res
        .json()
        .catch(() => null)) as CartApiResponse | null;

      if (!res.ok || !body?.success) {
        throw new Error(body?.error || "Failed to load your cart.");
      }

      mergeProductsIntoCache(body.products);
      return sanitizeCartItemsMap(body.items);
    },
  });

  const items: CartItemsMap = useMemo(() => {
    if (user) {
      return userCartQuery.data ?? {};
    }
    return guestItems;
  }, [user, userCartQuery.data, guestItems]);

  const totalItems = useMemo(
    () =>
      Object.values(items).reduce(
        (sum, entry) =>
          sum +
          (Number.isFinite(entry.quantity) && entry.quantity > 0
            ? entry.quantity
            : 0),
        0
      ),
    [items]
  );

  const uniqueCount = useMemo(() => Object.keys(items).length, [items]);

  /**
   * Resolves product details only for product IDs not already cached in `productsById`.
   * Backend uses `unstable_cache` per product ID to eliminate unnecessary Firestore reads.
   */
  const ensureProductsLoaded = useCallback(async () => {
    const ids = Array.from(
      new Set(Object.values(items).map((entry) => entry.productId))
    );
    const missing = ids.filter(
      (id) =>
        !(id in productsByIdRef.current) &&
        !inflightProductFetchRef.current.has(id)
    );

    if (missing.length === 0) return;

    missing.forEach((id) => inflightProductFetchRef.current.add(id));
    setIsLoadingProducts(true);

    try {
      const params = new URLSearchParams({
        ids: missing.slice(0, MAX_CART_UNIQUE_ITEMS).sort().join(","),
      });

      const res = await fetch(`/api/cart/products?${params.toString()}`, {
        method: "GET",
        headers: { Accept: "application/json" },
      });

      const body = (await res
        .json()
        .catch(() => null)) as CartProductsApiResponse | null;

      if (res.ok && body?.success && body.products) {
        mergeProductsIntoCache(body.products);
      }
    } catch (err) {
      console.error("CART_PRODUCTS_FETCH_ERROR:", err);
    } finally {
      missing.forEach((id) => inflightProductFetchRef.current.delete(id));
      setIsLoadingProducts(false);
    }
  }, [items, mergeProductsIntoCache]);

  // Flush any debounced quantity writes on pagehide so rapid clicks aren't lost
  useEffect(() => {
    if (typeof window === "undefined") return;

    const flushAll = () => {
      qtyDebounceRef.current.forEach(({ timer, flush }) => {
        clearTimeout(timer);
        flush();
      });
      qtyDebounceRef.current.clear();
    };

    window.addEventListener("pagehide", flushAll);
    return () => {
      window.removeEventListener("pagehide", flushAll);
      flushAll();
    };
  }, []);

  const addToCart = useCallback(
    async (
      productOrId: ShopProduct | string,
      rawQuantity = 1,
      rawSize?: ProductSize | string
    ) => {
      setError(null);
      const productObj = typeof productOrId === "string" ? null : productOrId;
      const productId = sanitizeProductId(
        typeof productOrId === "string" ? productOrId : productOrId.id
      );
      const quantity = sanitizeCartQuantity(rawQuantity);
      const size = sanitizeOrderSize(rawSize);

      if (
        !productId ||
        quantity <= 0 ||
        !size ||
        (productObj && !isValidSizeForSection(size, productObj.section))
      ) {
        setError("Please select a valid product, size, and quantity.");
        return false;
      }

      const itemKey = makeCartItemKey(productId, size);

      if (productObj) {
        mergeProductsIntoCache({ [productId]: productObj });
      }

      if (!user) {
        let exceededLimit = false;
        setGuestItems((prev) => {
          const currentQty = prev[itemKey]?.quantity ?? 0;
          if (
            currentQty === 0 &&
            Object.keys(prev).length >= MAX_CART_UNIQUE_ITEMS
          ) {
            exceededLimit = true;
            return prev;
          }
          const next: CartItemsMap = {
            ...prev,
            [itemKey]: {
              productId,
              size,
              quantity: Math.min(MAX_CART_ITEM_QTY, currentQty + quantity),
            },
          };
          writeGuestCart(next);
          return next;
        });
        if (exceededLimit) {
          setError(`Cart can hold at most ${MAX_CART_UNIQUE_ITEMS} items.`);
          return false;
        }
        return true;
      }

      const queryKey = getUserCartQueryKey(user.uid);
      const previous =
        queryClient.getQueryData<CartItemsMap>(queryKey) ?? {};

      if (
        !(itemKey in previous) &&
        Object.keys(previous).length >= MAX_CART_UNIQUE_ITEMS
      ) {
        setError(`Cart can hold at most ${MAX_CART_UNIQUE_ITEMS} items.`);
        return false;
      }

      const optimistic: CartItemsMap = {
        ...previous,
        [itemKey]: {
          productId,
          size,
          quantity: Math.min(
            MAX_CART_ITEM_QTY,
            (previous[itemKey]?.quantity ?? 0) + quantity
          ),
        },
      };

      queryClient.setQueryData(queryKey, optimistic);
      setPendingMutations((c) => c + 1);

      try {
        const idToken = await user.getIdToken();
        const res = await fetch("/api/cart", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${idToken}`,
          },
          body: JSON.stringify({ productId, quantity, size }),
        });

        const body = (await res
          .json()
          .catch(() => null)) as { success?: boolean; error?: string } | null;

        if (!res.ok || !body?.success) {
          throw new Error(body?.error || "Could not add item to cart.");
        }

        return true;
      } catch (err) {
        queryClient.setQueryData(queryKey, previous);
        setError(
          err instanceof Error ? err.message : "Could not add item to cart."
        );
        return false;
      } finally {
        setPendingMutations((c) => Math.max(0, c - 1));
      }
    },
    [user, queryClient, mergeProductsIntoCache]
  );

  const updateQuantity = useCallback(
    async (rawItemKey: string, rawQuantity: number) => {
      setError(null);
      const itemKey = sanitizeCartItemKey(rawItemKey);
      const parsed = parseCartItemKey(rawItemKey);
      if (!itemKey || !parsed) return;

      const quantity = sanitizeCartQuantity(rawQuantity, { allowZero: true });

      if (!user) {
        setGuestItems((prev) => {
          const existing = prev[itemKey];
          if (!existing && quantity <= 0) return prev;
          const next = { ...prev };
          if (quantity <= 0) {
            delete next[itemKey];
          } else {
            next[itemKey] = {
              productId: existing?.productId ?? parsed.productId,
              size: existing?.size ?? parsed.size,
              quantity,
            };
          }
          writeGuestCart(next);
          return next;
        });
        return;
      }

      const queryKey = getUserCartQueryKey(user.uid);
      const previous =
        queryClient.getQueryData<CartItemsMap>(queryKey) ?? {};

      const existing = previous[itemKey];
      const optimistic = { ...previous };
      if (quantity <= 0) {
        delete optimistic[itemKey];
      } else {
        optimistic[itemKey] = {
          productId: existing?.productId ?? parsed.productId,
          size: existing?.size ?? parsed.size,
          quantity,
        };
      }
      queryClient.setQueryData(queryKey, optimistic);

      const existingPending = qtyDebounceRef.current.get(itemKey);
      if (existingPending) {
        clearTimeout(existingPending.timer);
        qtyDebounceRef.current.delete(itemKey);
      }

      const commitPatch = async () => {
        qtyDebounceRef.current.delete(itemKey);
        setPendingMutations((c) => c + 1);
        try {
          const idToken = await user.getIdToken();
          const res = await fetch("/api/cart", {
            method: "PATCH",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${idToken}`,
            },
            body: JSON.stringify({
              itemKey,
              productId: existing?.productId ?? parsed.productId,
              size: existing?.size ?? parsed.size ?? undefined,
              quantity,
            }),
            keepalive: true,
          });

          const body = (await res
            .json()
            .catch(() => null)) as { success?: boolean; error?: string } | null;

          if (!res.ok || !body?.success) {
            throw new Error(body?.error || "Failed to update quantity.");
          }
        } catch (err) {
          queryClient.setQueryData(queryKey, previous);
          setError(
            err instanceof Error ? err.message : "Failed to update quantity."
          );
        } finally {
          setPendingMutations((c) => Math.max(0, c - 1));
        }
      };

      const timer = setTimeout(() => {
        void commitPatch();
      }, 220);

      qtyDebounceRef.current.set(itemKey, {
        timer,
        flush: () => {
          void commitPatch();
        },
      });
    },
    [user, queryClient]
  );

  const updateItemSize = useCallback(
    async (rawItemKey: string, rawNewSize: ProductSize | string) => {
      setError(null);
      const oldItemKey = sanitizeCartItemKey(rawItemKey);
      const parsed = parseCartItemKey(rawItemKey);
      const newSize = sanitizeOrderSize(rawNewSize);
      if (!oldItemKey || !parsed || !newSize) return;

      const existingPending = qtyDebounceRef.current.get(oldItemKey);
      if (existingPending) {
        clearTimeout(existingPending.timer);
        qtyDebounceRef.current.delete(oldItemKey);
      }

      if (!user) {
        setGuestItems((prev) => {
          const current = prev[oldItemKey];
          if (!current) return prev;
          const newItemKey = makeCartItemKey(current.productId, newSize);
          if (newItemKey === oldItemKey && current.size === newSize) {
            return prev;
          }
          const next = { ...prev };
          delete next[oldItemKey];
          const existingTargetQty = next[newItemKey]?.quantity ?? 0;
          next[newItemKey] = {
            productId: current.productId,
            size: newSize,
            quantity: Math.min(
              MAX_CART_ITEM_QTY,
              existingTargetQty + current.quantity
            ),
          };
          writeGuestCart(next);
          return next;
        });
        return;
      }

      const queryKey = getUserCartQueryKey(user.uid);
      const previous =
        queryClient.getQueryData<CartItemsMap>(queryKey) ?? {};
      const current = previous[oldItemKey];
      if (!current) return;

      const newItemKey = makeCartItemKey(current.productId, newSize);
      if (newItemKey === oldItemKey && current.size === newSize) return;

      const optimistic = { ...previous };
      delete optimistic[oldItemKey];
      const existingTargetQty = optimistic[newItemKey]?.quantity ?? 0;
      optimistic[newItemKey] = {
        productId: current.productId,
        size: newSize,
        quantity: Math.min(
          MAX_CART_ITEM_QTY,
          existingTargetQty + current.quantity
        ),
      };
      queryClient.setQueryData(queryKey, optimistic);
      setPendingMutations((c) => c + 1);

      try {
        const idToken = await user.getIdToken();
        const res = await fetch("/api/cart", {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${idToken}`,
          },
          body: JSON.stringify({
            oldItemKey,
            newSize,
            quantity: current.quantity,
          }),
        });

        const body = (await res
          .json()
          .catch(() => null)) as { success?: boolean; error?: string } | null;

        if (!res.ok || !body?.success) {
          throw new Error(body?.error || "Failed to update size.");
        }
      } catch (err) {
        queryClient.setQueryData(queryKey, previous);
        setError(err instanceof Error ? err.message : "Failed to update size.");
      } finally {
        setPendingMutations((c) => Math.max(0, c - 1));
      }
    },
    [user, queryClient]
  );

  const removeItem = useCallback(
    async (rawItemKey: string) => {
      setError(null);
      const itemKey = sanitizeCartItemKey(rawItemKey);
      if (!itemKey) return;

      const existingPending = qtyDebounceRef.current.get(itemKey);
      if (existingPending) {
        clearTimeout(existingPending.timer);
        qtyDebounceRef.current.delete(itemKey);
      }

      if (!user) {
        setGuestItems((prev) => {
          if (!(itemKey in prev)) return prev;
          const next = { ...prev };
          delete next[itemKey];
          writeGuestCart(next);
          return next;
        });
        return;
      }

      const queryKey = getUserCartQueryKey(user.uid);
      const previous =
        queryClient.getQueryData<CartItemsMap>(queryKey) ?? {};

      const optimistic = { ...previous };
      delete optimistic[itemKey];
      queryClient.setQueryData(queryKey, optimistic);
      setPendingMutations((c) => c + 1);

      try {
        const idToken = await user.getIdToken();
        const res = await fetch(
          `/api/cart?itemKey=${encodeURIComponent(itemKey)}`,
          {
            method: "DELETE",
            headers: {
              Authorization: `Bearer ${idToken}`,
            },
          }
        );

        const body = (await res
          .json()
          .catch(() => null)) as { success?: boolean; error?: string } | null;

        if (!res.ok || !body?.success) {
          throw new Error(body?.error || "Failed to remove item.");
        }
      } catch (err) {
        queryClient.setQueryData(queryKey, previous);
        setError(err instanceof Error ? err.message : "Failed to remove item.");
      } finally {
        setPendingMutations((c) => Math.max(0, c - 1));
      }
    },
    [user, queryClient]
  );

  const clearCart = useCallback(
    async (options?: { skipRemote?: boolean }) => {
      setError(null);

      qtyDebounceRef.current.forEach(({ timer }) => clearTimeout(timer));
      qtyDebounceRef.current.clear();

      if (!user) {
        setGuestItems({});
        clearGuestCart();
        return;
      }

      const queryKey = getUserCartQueryKey(user.uid);
      const previous = queryClient.getQueryData<CartItemsMap>(queryKey) ?? {};

      queryClient.setQueryData(queryKey, {});

      if (options?.skipRemote) {
        return;
      }

      setPendingMutations((c) => c + 1);

      try {
        const idToken = await user.getIdToken();
        const res = await fetch("/api/cart", {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${idToken}`,
          },
        });

        const body = (await res
          .json()
          .catch(() => null)) as { success?: boolean; error?: string } | null;

        if (!res.ok || !body?.success) {
          throw new Error(body?.error || "Failed to clear cart.");
        }
      } catch (err) {
        queryClient.setQueryData(queryKey, previous);
        setError(err instanceof Error ? err.message : "Failed to clear cart.");
      } finally {
        setPendingMutations((c) => Math.max(0, c - 1));
      }
    },
    [user, queryClient]
  );

  const refreshCart = useCallback(async () => {
    setError(null);
    if (!user) {
      setGuestItems(readGuestCart());
      await ensureProductsLoaded();
      return;
    }
    await userCartQuery.refetch();
  }, [user, ensureProductsLoaded, userCartQuery]);

  const clearError = useCallback(() => setError(null), []);

  const isLoading =
    authLoading ||
    !guestHydrated ||
    (Boolean(user) && userCartQuery.isLoading);

  const queryError = user ? userCartQuery.error?.message ?? null : null;

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      productsById,
      totalItems,
      uniqueCount,
      isLoading,
      isLoadingProducts,
      isMutating: pendingMutations > 0,
      error: error ?? queryError,
      isGuest: !user,
      addToCart,
      updateQuantity,
      updateItemSize,
      removeItem,
      clearCart,
      ensureProductsLoaded,
      refreshCart,
      clearError,
    }),
    [
      items,
      productsById,
      totalItems,
      uniqueCount,
      isLoading,
      isLoadingProducts,
      pendingMutations,
      error,
      queryError,
      user,
      addToCart,
      updateQuantity,
      updateItemSize,
      removeItem,
      clearCart,
      ensureProductsLoaded,
      refreshCart,
      clearError,
    ]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart must be used inside CartProvider.");
  }
  return ctx;
}
