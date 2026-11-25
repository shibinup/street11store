"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowIcon,
  CheckIcon,
  ShieldIcon,
  TruckIcon,
} from "@/app/components/icons";

interface CartItem {
  id: string;
  name: string;
  price: number;
  size: string;
  quantity: number;
  image: string;
  customPrint?: string;
}

const INITIAL_CART: CartItem[] = [
  {
    id: "cart-1",
    name: "Street 11 CR7 SIUUU Championship Edition Jersey",
    price: 1899,
    size: "L",
    quantity: 1,
    image:
      "https://images.unsplash.com/photo-1517466787929-bc90951d0974?q=80&w=800&auto=format&fit=crop",
    customPrint: "#7 RONALDO",
  },
  {
    id: "cart-2",
    name: "Street 11 Pitch Precision Grip Socks",
    price: 699,
    size: "FREE SIZE",
    quantity: 2,
    image:
      "https://images.unsplash.com/photo-1518609878373-06d740f60d8b?q=80&w=800&auto=format&fit=crop",
  },
];

export default function CartPage() {
  const [items, setItems] = useState<CartItem[]>(INITIAL_CART);
  const [promoCode, setPromoCode] = useState("");
  const [discountPercent, setDiscountPercent] = useState(0);
  const [promoMessage, setPromoMessage] = useState("");
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [orderCompleted, setOrderCompleted] = useState(false);

  const updateQuantity = (id: string, delta: number) => {
    setItems((prev) =>
      prev
        .map((item) => {
          if (item.id === id) {
            const newQty = item.quantity + delta;
            return newQty > 0 ? { ...item, quantity: newQty } : null;
          }
          return item;
        })
        .filter(Boolean) as CartItem[]
    );
  };

  const removeItem = (id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  const updateSize = (id: string, newSize: string) => {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, size: newSize } : item))
    );
  };

  const applyPromo = (e: React.FormEvent) => {
    e.preventDefault();
    if (promoCode.trim().toUpperCase() === "STREET11") {
      setDiscountPercent(15);
      setPromoMessage("15% VIP Locker Room discount applied!");
    } else {
      setPromoMessage("Invalid promo code. Try 'STREET11' for 15% off.");
    }
  };

  const subtotal = items.reduce((acc, it) => acc + it.price * it.quantity, 0);
  const discountAmount = Math.round((subtotal * discountPercent) / 100);
  const shippingFee = subtotal >= 1499 || subtotal === 0 ? 0 : 99;
  const total = subtotal - discountAmount + shippingFee;

  const handleCheckout = () => {
    setIsCheckingOut(true);
    setTimeout(() => {
      setIsCheckingOut(false);
      setOrderCompleted(true);
    }, 1000);
  };

  return (
    <div className="min-h-screen bg-[#F7F5F0] text-black">
      {/* =========================================================
          HERO / HEADER
      ========================================================= */}
      <section className="pt-12 pb-8 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-black/15">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#EFECE4] border border-black/15 text-black text-xs font-mono uppercase tracking-widest mb-3">
              <span className="w-2 h-2 rounded-full bg-black animate-pulse" />
              Locker Room Checkout
            </div>
            <h1 className="font-bebas text-4xl sm:text-6xl uppercase tracking-wide text-black leading-none">
              Shopping Cart
            </h1>
          </div>

          <div className="text-xs font-mono text-black/65">
            {items.length} {items.length === 1 ? "Item" : "Items"} in Vault Bag
          </div>
        </div>

        {/* Free Shipping Progress */}
        {subtotal > 0 && (
          <div className="mt-6 p-4 rounded-xl border border-black/15 bg-white flex flex-col sm:flex-row items-center justify-between gap-3 shadow-xs">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-[#EFECE4] border border-black/15 text-black flex items-center justify-center shrink-0">
                <TruckIcon className="w-4 h-4" />
              </div>
              <div className="text-xs font-mono text-black">
                {subtotal >= 1499 ? (
                  <span className="font-bold uppercase">
                    You have unlocked FREE Express Air Dispatch!
                  </span>
                ) : (
                  <span>
                    Add ₹{1499 - subtotal} more gear to qualify for{" "}
                    <strong className="font-black">FREE Express Air Dispatch</strong>.
                  </span>
                )}
              </div>
            </div>
            <span className="text-[11px] font-mono text-black/60">
              Threshold: ₹1,499
            </span>
          </div>
        )}
      </section>

      {/* =========================================================
          CART CONTENT
      ========================================================= */}
      <section className="py-6 pb-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        {orderCompleted ? (
          <div className="max-w-xl mx-auto text-center py-16 space-y-6 bg-white p-8 rounded-2xl border-2 border-black shadow-editorial">
            <div className="w-16 h-16 rounded-full bg-[#EFECE4] border-2 border-black text-black flex items-center justify-center mx-auto text-2xl font-black">
              ✓
            </div>
            <h2 className="font-bebas text-4xl uppercase tracking-wide text-black">
              Order Placed Successfully!
            </h2>
            <p className="text-xs sm:text-sm text-black/75 font-sans">
              Thank you for repping Street 11. Your kit has entered the custom
              tailoring queue. Order tracking number is generated.
            </p>
            <div className="p-4 bg-[#EFECE4] rounded-xl border border-black/15 font-mono text-xs text-black/70">
              <span>Order ID: </span>
              <strong className="text-black font-black">ST11-9482</strong>
            </div>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2">
              <Link
                href="/tracking"
                className="w-full sm:w-auto px-6 py-3 bg-white border-2 border-black text-black hover:bg-black hover:text-[#FAF9F6] font-black uppercase text-xs rounded-lg transition-all font-mono"
              >
                Track This Order →
              </Link>
              <Link
                href="/shop"
                className="w-full sm:w-auto px-6 py-3 bg-[#EFECE4] text-black hover:bg-black/10 font-mono text-xs rounded-lg border border-black/15 transition-all"
              >
                Back to Shop
              </Link>
            </div>
          </div>
        ) : items.length === 0 ? (
          <div className="text-center py-24 space-y-4 max-w-md mx-auto">
            <div className="w-16 h-16 rounded-full bg-[#EFECE4] border border-black/15 flex items-center justify-center mx-auto text-black text-2xl">
              🛒
            </div>
            <h3 className="font-bebas text-3xl uppercase text-black tracking-wide">
              Your Cart Is Empty
            </h3>
            <p className="text-xs text-black/70 font-sans">
              Explore the latest matchday kits, five sleeve editions, and
              archival player celebration drops in the vault.
            </p>
            <Link
              href="/shop"
              className="inline-flex items-center gap-2 px-6 py-3 bg-white border-2 border-black text-black hover:bg-black hover:text-[#FAF9F6] font-black uppercase text-xs rounded-lg transition-all font-mono"
            >
              <span>Explore Vault Catalog</span>
              <ArrowIcon />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
            {/* ITEMS LIST */}
            <div className="lg:col-span-2 space-y-4">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="p-4 sm:p-6 rounded-2xl border border-black/10 bg-white shadow-xs flex flex-col sm:flex-row items-start sm:items-center gap-4 sm:gap-6 justify-between"
                >
                  {/* Thumbnail & Title */}
                  <div className="flex items-center gap-4">
                    <div className="w-20 h-20 rounded-xl overflow-hidden bg-[#EFECE4] border border-black/10 shrink-0">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.image}
                        alt={item.name}
                        className="w-full h-full object-cover"
                      />
                    </div>

                    <div className="space-y-1">
                      <h3 className="font-bebas text-xl tracking-wide text-black leading-snug">
                        {item.name}
                      </h3>

                      {item.customPrint && (
                        <span className="text-[11px] font-mono text-black font-bold block bg-[#EFECE4] w-fit px-2 py-0.5 rounded border border-black/10">
                          Print: {item.customPrint}
                        </span>
                      )}

                      <div className="flex items-center gap-2 pt-1">
                        <span className="text-[11px] font-mono text-black/60 uppercase">
                          Size:
                        </span>
                        <select
                          value={item.size}
                          onChange={(e) => updateSize(item.id, e.target.value)}
                          className="bg-[#FAF9F6] border border-black/20 rounded px-2 py-0.5 text-xs font-mono text-black focus:outline-none focus:border-black cursor-pointer"
                        >
                          <option value="S">S</option>
                          <option value="M">M</option>
                          <option value="L">L</option>
                          <option value="XL">XL</option>
                          <option value="2XL">2XL</option>
                          <option value="FREE SIZE">FREE SIZE</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* Quantity Stepper & Price */}
                  <div className="flex sm:flex-col items-center sm:items-end justify-between w-full sm:w-auto gap-3 pt-3 sm:pt-0 border-t sm:border-t-0 border-black/10">
                    <span className="text-base font-black font-mono text-black">
                      ₹{(item.price * item.quantity).toLocaleString("en-IN")}
                    </span>

                    <div className="flex items-center gap-2">
                      <div className="flex items-center border border-black/20 bg-[#FAF9F6] rounded-lg">
                        <button
                          onClick={() => updateQuantity(item.id, -1)}
                          className="w-7 h-7 flex items-center justify-center text-black/70 hover:text-black transition-colors cursor-pointer"
                          aria-label="Decrease quantity"
                        >
                          -
                        </button>
                        <span className="w-8 text-center text-xs font-mono font-bold text-black">
                          {item.quantity}
                        </span>
                        <button
                          onClick={() => updateQuantity(item.id, 1)}
                          className="w-7 h-7 flex items-center justify-center text-black/70 hover:text-black transition-colors cursor-pointer"
                          aria-label="Increase quantity"
                        >
                          +
                        </button>
                      </div>

                      <button
                        onClick={() => removeItem(item.id)}
                        className="text-xs text-black/60 hover:text-red-600 font-mono px-2 py-1 cursor-pointer"
                        aria-label="Remove item"
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* ORDER SUMMARY */}
            <div className="rounded-2xl border border-black/15 bg-white p-6 sm:p-8 shadow-editorial space-y-6">
              <h3 className="font-bebas text-2xl uppercase tracking-wide text-black pb-4 border-b border-black/10">
                Order Summary
              </h3>

              {/* Promo Form */}
              <form onSubmit={applyPromo} className="space-y-2">
                <label className="block text-[11px] font-mono text-black/70 uppercase font-bold">
                  Locker Room Promo Code
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={promoCode}
                    onChange={(e) => setPromoCode(e.target.value)}
                    placeholder="Enter STREET11"
                    className="flex-1 bg-[#FAF9F6] border border-black/20 rounded-lg px-3 py-2 text-xs font-mono uppercase text-black placeholder:text-black/40 focus:outline-none focus:border-black"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 bg-[#EFECE4] border border-black/20 hover:bg-black hover:text-[#FAF9F6] text-black font-mono text-xs uppercase font-bold rounded-lg transition-all cursor-pointer"
                  >
                    Apply
                  </button>
                </div>
                {promoMessage && (
                  <p
                    className={`text-[11px] font-mono mt-1 ${
                      discountPercent > 0 ? "text-emerald-700" : "text-red-600"
                    }`}
                  >
                    {promoMessage}
                  </p>
                )}
              </form>

              {/* Cost Breakdown */}
              <div className="space-y-3 pt-3 border-t border-black/10 text-xs font-mono">
                <div className="flex justify-between text-black/70">
                  <span>Subtotal</span>
                  <span className="text-black font-bold">
                    ₹{subtotal.toLocaleString("en-IN")}
                  </span>
                </div>

                {discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-700 font-bold">
                    <span>Discount (15%)</span>
                    <span>-₹{discountAmount.toLocaleString("en-IN")}</span>
                  </div>
                )}

                <div className="flex justify-between text-black/70">
                  <span>Express Air Shipping</span>
                  <span className="text-black font-bold">
                    {shippingFee === 0 ? "FREE" : `₹${shippingFee}`}
                  </span>
                </div>

                <div className="pt-3 border-t border-black/15 flex justify-between items-baseline text-base font-black text-black">
                  <span>Total</span>
                  <span className="text-black font-mono text-xl">
                    ₹{total.toLocaleString("en-IN")}
                  </span>
                </div>
              </div>

              {/* Checkout Button */}
              <button
                onClick={handleCheckout}
                disabled={isCheckingOut}
                className="w-full py-3.5 bg-[#FAF9F6] border-2 border-black hover:bg-black text-black hover:text-[#FAF9F6] font-black uppercase text-xs tracking-wider rounded-lg transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                {isCheckingOut ? (
                  <>
                    <span className="w-4 h-4 rounded-full border-2 border-current border-t-transparent animate-spin" />
                    <span>Processing Order...</span>
                  </>
                ) : (
                  <>
                    <span>Proceed To Checkout</span>
                    <ArrowIcon />
                  </>
                )}
              </button>

              {/* Guarantees */}
              <div className="pt-4 border-t border-black/10 space-y-2 text-[11px] font-mono text-black/70">
                <div className="flex items-center gap-2">
                  <CheckIcon className="w-3.5 h-3.5 text-black" />
                  <span>7-Day Sizing Exchange Guarantee</span>
                </div>
                <div className="flex items-center gap-2">
                  <ShieldIcon className="w-3.5 h-3.5 text-black" />
                  <span>100% Genuine Matchday Grade Weave</span>
                </div>
                <div className="flex items-center gap-2">
                  <TruckIcon className="w-3.5 h-3.5 text-black" />
                  <span>Tracked Pan-India Courier Delivery</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
