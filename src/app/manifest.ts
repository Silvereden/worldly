import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Worldly — le jeu en famille",
    short_name: "Worldly",
    description: "Capitales, drapeaux, maths, sciences et culture : chacun joue à son niveau.",
    start_url: "/",
    display: "standalone",
    background_color: "#f6f3ee",
    theme_color: "#d9622b",
    lang: "fr",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
