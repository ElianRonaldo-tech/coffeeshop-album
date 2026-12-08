import { supabase } from "./supabase";

export type NewItem = { dishId: string | null; name: string; category: string; drink: boolean; price?: number | null; rating: number; comment?: string };

/** Enregistre un repas : plats nouveaux, photo, repas, puis plats notés. Renvoie les identifiants des plats. */
export async function saveMeal(opts: {
  uid: string; placeId: string; items: NewItem[]; photo: Blob | null; comment: string; privateNote?: string;
  ambiance?: number; service?: number; anonymous?: boolean; verified: boolean; distance: number | null;
}): Promise<string[]> {
  if (!supabase) throw new Error("no db");
  const ids: string[] = [];
  for (const it of opts.items) {
    if (it.dishId) { ids.push(it.dishId); continue; }
    const { data, error } = await supabase.from("user_dishes").insert({
      place_id: opts.placeId, name: it.name, category: it.drink ? "boisson" : it.category, is_drink: it.drink, price: it.price ?? null,
    }).select("id").single();
    if (error) throw error;
    ids.push(data.id);
  }
  let photo_path: string | null = null;
  if (opts.photo) {
    photo_path = `${opts.uid}/${crypto.randomUUID()}.jpg`;
    const up = await supabase.storage.from("meal-photos").upload(photo_path, opts.photo, { contentType: "image/jpeg" });
    if (up.error) throw up.error;
  }
  const { data: meal, error } = await supabase.from("meals").insert({
    place_id: opts.placeId, ambiance: opts.ambiance || null, service: opts.service || null,
    comment: opts.comment.trim() || null, private_note: opts.privateNote?.trim() || null, photo_path,
    anonymous: !!opts.anonymous, verified: opts.verified, distance_m: opts.distance,
  }).select("id").single();
  if (error) throw error;
  const { error: e2 } = await supabase.from("meal_items").insert(opts.items.map((it, i) => ({
    meal_id: meal.id, dish_id: ids[i], is_drink: it.drink, rating: it.rating || null, comment: it.comment?.trim() || null,
  })));
  if (e2) throw e2;
  return ids;
}
