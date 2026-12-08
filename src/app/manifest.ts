import type { MetadataRoute } from "next";
import { APP_NAME } from "@/config/brand";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: APP_NAME, short_name: APP_NAME, start_url: "/", display: "standalone",
    background_color: "#0e1413", theme_color: "#0e1413",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
