import { FoodIcon } from "./Art";
import { StarsView } from "./Stars";
import { tierOf, type Dish } from "@/lib/data";

/** Repas sans photo : une tuile illustrée avec le plat et sa note, pour ne jamais laisser de trou. */
export function DishTile({ dish, rating, compact = false, iconOnly = false }: { dish: Dish | null; rating?: number | null; compact?: boolean; iconOnly?: boolean }) {
  return (
    <div className="relative flex h-full w-full flex-col items-center justify-center gap-1 overflow-hidden bg-[radial-gradient(circle_at_50%_38%,#fff7ea_0%,#f6e3cc_55%,#efd2b4_100%)] p-2 text-center">
      <FoodIcon category={dish?.category ?? "plate"} tier={dish ? tierOf(dish) : "rare"} className={iconOnly ? "h-3/4 w-3/4" : compact ? "h-1/2 w-1/2" : "h-2/5 w-2/5"} />
      {dish && !iconOnly && <p className={`line-clamp-2 font-display font-bold leading-tight text-ink ${compact ? "text-[11px]" : "text-xl"}`}>{dish.name}</p>}
      {!compact && rating != null && <StarsView value={Number(rating)} size={18} />}
    </div>
  );
}
