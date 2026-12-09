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

export const avatarUrl = (path: string | null | undefined) => (path?.startsWith("https://") ? path : path && supabase ? supabase.storage.from("avatars").getPublicUrl(path).data.publicUrl : null);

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

/** Envoie une photo de profil (galerie ou appareil photo), réduite à 512 px, et l'enregistre sur le profil. */
export async function uploadProfilePhoto(uid: string, file: File, save = true) {
  if (!supabase) return null;
  const { shrinkImage } = await import("./image");
  const blob = await shrinkImage(file, 512, 0.85);
  const path = `${uid}/${Date.now()}.jpg`;
  const up = await supabase.storage.from("avatars").upload(path, blob, { contentType: "image/jpeg" });
  if (up.error) return null;
  if (save) await supabase.from("profiles").update({ photo_path: path, updated_at: new Date().toISOString() }).eq("id", uid);
  return path;
}

// ---- Classement, plats de la semaine, notifications ----
export type LeaderRow = { user_id: string; pseudo: string; avatar: unknown; photo: string | null; meals: number; dishes: number; places: number; me: boolean };
export type WeekDish = { dish_id: string; avg_rating: number; ratings: number };
export type Notif = { kind: "like" | "comment" | "follow" | "request"; pseudo: string; avatar: unknown; photo: string | null; meal_id: string | null; meal_photo: string | null; dish_id: string | null; body: string | null; created_at: string };

export async function loadLeaderboard(days: number) {
  if (!supabase) return [];
  const { data } = await supabase.rpc("friends_leaderboard", { p_days: days });
  return (data as LeaderRow[]) ?? [];
}
export async function loadDishesOfWeek() {
  if (!supabase) return [];
  const { data } = await supabase.rpc("dishes_of_week");
  return (data as WeekDish[]) ?? [];
}
export async function loadNotifications() {
  if (!supabase) return [];
  const { data } = await supabase.rpc("notifications");
  return (data as Notif[]) ?? [];
}
export async function notificationsUnread() {
  if (!supabase) return 0;
  const { data } = await supabase.rpc("notifications_unread");
  return typeof data === "number" ? data : 0;
}
export async function markNotificationsSeen() {
  if (supabase) await supabase.rpc("notifications_seen");
}
