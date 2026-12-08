"use client";
import { usePathname } from "next/navigation";
import { TabBar } from "./TabBar";

/** Les pages de l'app ont la barre d'onglets ; la présentation de bienvenue (/bienvenue) prend toute la largeur. */
export function AppShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  if (path.startsWith("/bienvenue")) return <>{children}</>;
  return (
    <>
      <main className="mx-auto min-h-dvh max-w-xl pb-28">{children}</main>
      <TabBar />
    </>
  );
}
