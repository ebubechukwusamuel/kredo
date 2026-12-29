import type { MetadataRoute } from "next"

// Makes Kredo installable, and iPhones need this for notifications
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/dashboard",
    name: "Kredo",
    short_name: "Kredo",
    description: "Proposals, invoices and receipts for freelancers and studios.",
    start_url: "/dashboard",
    scope: "/",
    display: "standalone",
    background_color: "#1c1d21",
    theme_color: "#1c1d21",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "New invoice", url: "/invoices/new" },
      { name: "New proposal", url: "/proposals/new" },
    ],
  }
}
