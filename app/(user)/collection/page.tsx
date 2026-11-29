import type { Metadata } from "next";
import ShopPageShell from "@/app/components/ShopPageShell";

export const metadata: Metadata = {
  title: "Full Collection | Street 11 Store",
  description:
    "Explore the complete Street 11 football kit collection — filter by embroidery, sublimation, normal finish, sleeve cut, and price range.",
};

export default function CollectionPage(props: PageProps<"/collection">) {
  return <ShopPageShell searchParams={props.searchParams} />;
}
