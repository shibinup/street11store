import type { Metadata } from "next";
import ShopPageShell from "@/app/components/ShopPageShell";

export const metadata: Metadata = {
  title: "Shop Vault Collection | Street 11 Store",
  description:
    "Browse official football matchday kits, embroidery & sublimation jerseys, and streetwear essentials with instant filter and search.",
};

export default function ShopPage(props: PageProps<"/shop">) {
  return <ShopPageShell searchParams={props.searchParams} />;
}
