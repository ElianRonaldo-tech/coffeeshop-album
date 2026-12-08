import { Suspense } from "react";
import { DishView } from "./DishView";

export default function Page() {
  return <Suspense><DishView /></Suspense>;
}
