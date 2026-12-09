"use client";
import { usePathname } from "next/navigation";
import { TabBar } from "./TabBar";
import { Splash } from "./Splash";
import { InstallHint } from "./InstallHint";

/** Les pages de l'app ont la barre d'onglets ; la présentation de bienvenue (/bienvenue) prend toute la largeur. */
export function AppShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  if (path.startsWith("/bienvenue")) return <>{children}</>;
  // Une discussion prend tout l'écran, comme dans les messageries : pas de barre d'onglets.
  if (path.startsWith("/messages/chat")) return <main className="mx-auto max-w-xl">{children}</main>;
  return (
    <>
      <main key={path} className={path === "/" ? "page-in mx-auto max-w-xl" : "page-in mx-auto min-h-dvh max-w-xl pb-24"}>{children}</main>
      <TabBar />
      <InstallHint />
      <Splash />
    </>
  );
}
