import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Church Friendlies",
    short_name: "Friendlies",
    description: "Play Bible quizzes and explore Scripture Trails.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#f5f5fc",
    theme_color: "#49305e",
    icons: [
      { src: "/brand/app-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/brand/app-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/brand/app-maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
