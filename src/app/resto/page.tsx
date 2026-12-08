import { Suspense } from "react";
import { RestoView } from "./RestoView";

export default function Page() {
  return <Suspense><RestoView /></Suspense>;
}
