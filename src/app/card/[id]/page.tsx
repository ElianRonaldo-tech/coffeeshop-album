import { Suspense } from "react";
import { notFound } from "next/navigation";
import { products, productById } from "@/lib/data";
import { CardView } from "./CardView";

export function generateStaticParams() { return products.map((p) => ({ id: p.id })); }

async function Inner({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!productById.has(id)) notFound();
  return <CardView id={id} />;
}

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return <Suspense><Inner params={params} /></Suspense>;
}
