import type { Metadata } from "next";
import { Landing } from "./Landing";
import { APP_NAME } from "@/config/brand";

export const metadata: Metadata = { title: `Bienvenue sur ${APP_NAME}` };

export default function Page() {
  return <Landing />;
}
