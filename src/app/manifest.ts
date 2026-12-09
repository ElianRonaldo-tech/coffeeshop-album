import type { MetadataRoute } from "next";
import { APP_NAME } from "@/config/brand";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: APP_NAME, short_name: APP_NAME, start_url: "/", display: "standalone",
    background_color: "#c22f25", theme_color: "#fbf3e6", orientation: "portrait", lang: "fr",
    description: "Note le plat exact que tu as aimé, collectionne-le et recommande-le à tes amis.",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
    ],
  };
}
