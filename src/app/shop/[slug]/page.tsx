import { Suspense } from "react";
import { notFound } from "next/navigation";
import { shops, shopBySlug } from "@/lib/data";
import { ShopView } from "./ShopView";

export function generateStaticParams() { return shops.map((s) => ({ slug: s.slug })); }

async function Inner({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const shop = shopBySlug.get(slug);
  if (!shop) notFound();
  return <ShopView shopId={shop.id} />;
}

export default function Page({ params }: { params: Promise<{ slug: string }> }) {
  return <Suspense><Inner params={params} /></Suspense>;
}
