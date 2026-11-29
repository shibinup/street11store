import React, { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ProductDetailClient from "@/app/components/ProductDetailClient";
import {
  getCachedProductIds,
  getProductById,
} from "@/app/lib/shopProductsServer";

export async function generateStaticParams() {
  const ids = await getCachedProductIds(20);
  if (ids.length === 0) {
    return [{ id: "__placeholder__" }];
  }
  return ids.map((id) => ({ id }));
}

export async function generateMetadata(
  props: PageProps<"/shop/[id]">
): Promise<Metadata> {
  const { id } = await props.params;
  const cleanId = decodeURIComponent(id || "").trim();

  if (!cleanId || cleanId === "__placeholder__") {
    return {
      title: "Product Not Found | Street 11 Store",
    };
  }

  const product = await getProductById(cleanId);

  if (!product) {
    return {
      title: "Product Not Found | Street 11 Store",
    };
  }

  return {
    title: `${product.name} | Street 11 Store`,
    description: product.description.slice(0, 160),
    openGraph: {
      title: product.name,
      description: product.description.slice(0, 160),
      images: product.images.slice(0, 3),
    },
  };
}

function ProductDetailSkeleton() {
  return (
    <div className="min-h-screen bg-[#F7F5F0] text-black">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 animate-pulse">
        <div className="h-4 w-48 rounded bg-black/10 mb-8" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
          <div className="lg:col-span-6 space-y-4">
            <div className="aspect-[4/5] rounded-2xl bg-[#EFECE4] border border-black/10" />
            <div className="grid grid-cols-3 gap-3">
              <div className="aspect-square rounded-xl bg-[#EFECE4]" />
              <div className="aspect-square rounded-xl bg-[#EFECE4]" />
              <div className="aspect-square rounded-xl bg-[#EFECE4]" />
            </div>
          </div>
          <div className="lg:col-span-6 space-y-5">
            <div className="h-6 w-32 rounded-full bg-black/10" />
            <div className="h-14 w-3/4 rounded-xl bg-black/10" />
            <div className="h-10 w-40 rounded-lg bg-black/10" />
            <div className="h-28 w-full rounded-xl bg-white border border-black/10" />
            <div className="h-44 w-full rounded-2xl bg-white border border-black/10" />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="h-14 rounded-xl bg-white border border-black/10" />
              <div className="h-14 rounded-xl bg-black/15" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

async function ProductDetailLoader({
  params,
}: {
  params: PageProps<"/shop/[id]">["params"];
}) {
  const { id } = await params;
  const cleanId = decodeURIComponent(id || "").trim();

  if (!cleanId || cleanId === "__placeholder__") {
    notFound();
  }

  const product = await getProductById(cleanId);

  if (!product) {
    notFound();
  }

  return <ProductDetailClient product={product} />;
}

export default function ProductDetailPage(
  props: PageProps<"/shop/[id]">
) {
  return (
    <Suspense fallback={<ProductDetailSkeleton />}>
      <ProductDetailLoader params={props.params} />
    </Suspense>
  );
}
