import { supabase } from "./supabase";

export type FeedItem = {
  id: string; user_id: string; pseudo: string; avatar: unknown; photo: string | null; place_id: string;
  ambiance: number | null; service: number | null; comment: string | null; meal_photo: string | null; verified: boolean;
  eaten_at: string; items: { dish_id: string; rating: number | null }[]; likes: number; liked: boolean; comments: number;
};
export type ProfileSummary = {
  id: string; followers: number; following: number; meals: number; dishes: number;
  my_status: "pending" | "accepted" | null; follows_me: boolean; can_see: boolean;
};
export type ProfileMeal = { id: string; place_id: string; meal_photo: string | null; eaten_at: string; items: { dish_id: string; rating: number | null }[]; likes: number };
export type Comment = { id: string; user_id: string; pseudo: string; avatar: unknown; photo: string | null; body: string; created_at: string };
export type Person = { pseudo: string; avatar: unknown; photo: string | null; is_private?: boolean };

export const avatarUrl = (path: string | null | undefined) => (path && supabase ? supabase.storage.from("avatars").getPublicUrl(path).data.publicUrl : null);

export async function loadFeed(before?: string) {
  if (!supabase) return [];
  const { data } = await supabase.rpc("feed", { p_before: before ?? null, p_limit: 20 });
  return (data as FeedItem[]) ?? [];
}

export async function setLike(mealId: string, on: boolean, uid: string) {
  if (!supabase) return;
  if (on) await supabase.from("meal_likes").insert({ meal_id: mealId, user_id: uid });
  else await supabase.from("meal_likes").delete().eq("meal_id", mealId).eq("user_id", uid);
}

export async function follow(targetId: string, on: boolean, uid: string) {
  if (!supabase) return;
  if (on) await supabase.from("follows").insert({ follower_id: uid, followee_id: targetId });
  else await supabase.from("follows").delete().eq("follower_id", uid).eq("followee_id", targetId);
}

/** Temps écoulé court, façon réseaux sociaux : « 5 min », « 3 h », « 2 j ». */
export function ago(iso: string, lang: string) {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  const rtf = new Intl.RelativeTimeFormat(lang, { numeric: "auto", style: "short" });
  if (s < 3600) return rtf.format(-Math.max(1, Math.round(s / 60)), "minute");
  if (s < 86400) return rtf.format(-Math.round(s / 3600), "hour");
  if (s < 604800) return rtf.format(-Math.round(s / 86400), "day");
  return new Date(iso).toLocaleDateString(lang, { day: "numeric", month: "short" });
}

// ---- Messages privés ----
export type Conversation = { other_id: string; pseudo: string; avatar: unknown; photo: string | null; last_body: string; last_at: string; last_mine: boolean; unread: number };
export type ChatMsg = { id: string; mine: boolean; body: string; dish_id: string | null; created_at: string };

export async function loadConversations() {
  if (!supabase) return [];
  const { data } = await supabase.rpc("conversations");
  return (data as Conversation[]) ?? [];
}
export async function loadChat(pseudo: string) {
  if (!supabase) return [];
  const { data } = await supabase.rpc("chat_with", { p_pseudo: pseudo });
  return ((data as ChatMsg[]) ?? []).reverse();
}
export async function sendMessage(to: string, body: string, dishId?: string | null) {
  if (!supabase) return false;
  const { error } = await supabase.from("messages").insert({ recipient_id: to, body, dish_id: dishId ?? null });
  return !error;
}
export async function unreadCount() {
  if (!supabase) return 0;
  const { data } = await supabase.rpc("unread_count");
  return typeof data === "number" ? data : 0;
}
