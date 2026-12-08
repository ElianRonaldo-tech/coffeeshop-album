import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

// Le prototype marche même sans base de données : la carte et les fiches restent visibles.
export const supabase: SupabaseClient | null = url && key ? createClient(url, key) : null;

export type Tasting = {
  id: string; user_id: string; product_id: string; taste: number | null; effect: number | null;
  private_note: string | null; review: string | null; review_public: boolean; anonymous: boolean;
  created_at: string;
};
export type PublicReview = {
  id: string; product_id: string; taste: number | null; effect: number | null; review: string;
  pseudo: string | null; avatar: unknown; created_at: string;
};
export type Profile = {
  id: string; pseudo: string; avatar: unknown; bio: string | null; home_city: string | null; country: string | null;
  favorite_type: "indica" | "sativa" | "hybrid" | "all" | null; favorite_form: string | null;
  experience: "curious" | "regular" | "connoisseur" | null; album_public: boolean; created_at: string;
};
