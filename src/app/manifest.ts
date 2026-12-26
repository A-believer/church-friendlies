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
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
    ],
  };
}
