"use client";
/* eslint-disable @next/next/no-img-element */
import { Avatar } from "./avatar/Avatar";
import { normalizeAvatar } from "./avatar/options";
import { avatarUrl } from "@/lib/social";

/** Photo de profil si elle existe, sinon l'avatar dessiné. */
export function UserPic({ photo, avatar, size = 36, name, ring = false }: { photo?: string | null; avatar?: unknown; size?: number; name?: string; ring?: boolean }) {
  const url = avatarUrl(photo);
  return (
    <span className={`inline-block shrink-0 overflow-hidden rounded-full bg-panel ${ring ? "ring-2 ring-leaf ring-offset-2 ring-offset-night" : ""}`} style={{ width: size, height: size }}>
      {url ? <img src={url} alt={name ?? ""} className="h-full w-full object-cover" /> : <Avatar config={normalizeAvatar(avatar)} size={size} title={name} />}
    </span>
  );
}
