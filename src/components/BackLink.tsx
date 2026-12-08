"use client";
import { useRouter } from "next/navigation";
import { useApp } from "./Providers";

export function BackLink() {
  const { t } = useApp();
  const router = useRouter();
  return (
    <button onClick={() => (history.length > 1 ? router.back() : router.push("/"))}
      className="flex min-h-11 w-fit items-center gap-1 text-sm text-mute">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M15 18l-6-6 6-6" /></svg>
      {t.back}
    </button>
  );
}
