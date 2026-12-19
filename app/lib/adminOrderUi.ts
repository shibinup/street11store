import {
  normalizeWhatsAppDigits,
  type AdminOrderRecord,
  type OrderFulfillmentStatus,
  type OrderPaymentStatus,
} from "@/app/types/order";

export function formatInr(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatOrderDate(isoString: string | null | undefined): string {
  if (!isoString) return "—";
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function getPaymentBadgeClass(status: OrderPaymentStatus): string {
  switch (status) {
    case "paid":
      return "border-emerald-300 bg-emerald-50 text-emerald-800";
    case "failed":
      return "border-red-300 bg-red-50 text-red-800";
    case "refunded":
      return "border-purple-300 bg-purple-50 text-purple-800";
    case "created":
    default:
      return "border-amber-300 bg-amber-50 text-amber-800";
  }
}

export function getFulfillmentBadgeClass(
  status: OrderFulfillmentStatus
): string {
  switch (status) {
    case "shipped":
    case "delivered":
      return "border-emerald-300 bg-emerald-50 text-emerald-800";
    case "rejected":
    case "cancelled":
      return "border-red-300 bg-red-50 text-red-800";
    case "processing":
      return "border-blue-300 bg-blue-50 text-blue-800";
    case "confirmed":
      return "border-black/25 bg-[#EFECE4] text-black";
    case "pending_payment":
    default:
      return "border-amber-300 bg-amber-50 text-amber-800";
  }
}

export function formatFulfillmentLabel(status: OrderFulfillmentStatus): string {
  switch (status) {
    case "pending_payment":
      return "Pending Payment";
    case "confirmed":
      return "Confirmed • Needs Action";
    case "processing":
      return "Processing";
    case "shipped":
      return "Shipped";
    case "rejected":
      return "Rejected";
    case "delivered":
      return "Delivered";
    case "cancelled":
      return "Cancelled";
    default:
      return status;
  }
}

export function buildAdminOrderSuccessWhatsAppMessage(
  order: AdminOrderRecord
): string {
  const itemLines =
    order.items.length > 0
      ? order.items
          .map((item, idx) => {
            const sizePart = item.size ? ` [Size: ${item.size}]` : "";
            return `${idx + 1}. ${item.name}${sizePart} × ${item.quantity} — ${formatInr(item.lineTotal)}`;
          })
          .join("\n")
      : "No items listed";

  const lines = [
    `Thank you for choosing Street 11 Store, ${order.customer.name || "Customer"}!`,
    "",
    `Order ID: ${order.orderNumber} (${order.razorpayOrderId})`,
    "",
    "Order List:",
    itemLines,
    "",
    `Total Kits: ${order.totalQuantity}`,
    `Subtotal: ${formatInr(order.originalSubtotal || order.subtotal)}`,
  ];

  if (order.discountAmount > 0) {
    lines.push(
      `Offer Savings${order.couponCode ? ` (${order.couponCode})` : ""}: -${formatInr(order.discountAmount)}`
    );
  }

  lines.push(
    `Shipping: ${formatInr(order.shippingFee)}`,
    `Total Paid: ${formatInr(order.totalAmount)} — Paid Successfully!`
  );

  if (order.trackingNote) {
    lines.push("", `Shipping Note: ${order.trackingNote}`);
  }

  lines.push(
    "",
    "Your order has been confirmed. We will keep you updated with dispatch & tracking details!"
  );

  return lines.join("\n");
}

export function buildCustomerWhatsAppUrl(
  rawWhatsapp: string,
  message: string
): string | null {
  const digits = normalizeWhatsAppDigits(rawWhatsapp || "");
  if (!digits || digits.length < 7) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}
