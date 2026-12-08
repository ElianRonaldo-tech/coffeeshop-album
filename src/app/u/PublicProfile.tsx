"use client";
import { useSearchParams } from "next/navigation";
import { ProfileView } from "@/components/ProfileView";
import { BackLink } from "@/components/BackLink";

export function PublicProfile() {
  const pseudo = useSearchParams().get("p") ?? "";
  return (
    <div>
      <div className="px-4 pt-[max(0.5rem,env(safe-area-inset-top))]"><BackLink /></div>
      <ProfileView pseudo={pseudo} />
    </div>
  );
}
