import type { MetadataRoute } from "next"

// Lets people add Kredo to their home screen, which iPhones require for notifications
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Kredo",
    short_name: "Kredo",
    start_url: "/dashboard",
    display: "standalone",
    background_color: "#1c1d21",
    theme_color: "#1c1d21",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  }
}
