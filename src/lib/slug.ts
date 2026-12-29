// Turns whatever was typed into a link-safe name: "Ebube Studio " -> "ebube-studio"
export function toSlug(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
}

// Names already used by the app's own pages
export const RESERVED_SLUGS = new Set([
  "api", "admin", "feedback", "suspended", "forgot-password", "reset-password", "offline", "templates", "clients", "dashboard", "expenses", "invoices", "login", "onboarding",
  "projects", "proposals", "register", "requests", "settings", "time",
])
