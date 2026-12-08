import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

// L'app marche même sans base de données : la carte et les fiches restent visibles.
export const supabase: SupabaseClient | null = url && key ? createClient(url, key) : null;

/** Une carte de l'album : un plat déjà mangé, avec la meilleure note donnée. */
export type AlbumEntry = { dish_id: string; rating: number | null; times: number; last: string };
export type DishReview = {
  id: string; rating: number | null; comment: string | null; photo_path: string | null; verified: boolean;
  pseudo: string | null; avatar: unknown; eaten_at: string;
};
export type PlaceReview = DishReview & { ambiance: number | null; service: number | null; items: { dish_id: string; rating: number | null }[] };
export const photoUrl = (path: string | null) => (path?.startsWith("https://") ? path : path && supabase ? supabase.storage.from("meal-photos").getPublicUrl(path).data.publicUrl : null);
export type Profile = {
  id: string; pseudo: string; avatar: unknown; bio: string | null; home_city: string | null; country: string | null;
  album_public: boolean; created_at: string; is_private?: boolean; photo_path?: string | null;
};
