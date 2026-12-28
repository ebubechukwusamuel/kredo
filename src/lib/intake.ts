// The choices shown on the public project request page
// Starting points for each kind of work. Users can edit every one of them.
export const WORK_TYPES = [
  {
    name: "Design and creative",
    services: ["Branding and logo", "UI/UX design", "Website design", "Presentation design", "Illustration", "Print design"],
    question: "",
    hint: "What should we design, who is it for, and what should it achieve?",
    files: "Your logo, brand guide, sketches or current design",
  },
  {
    name: "Development and tech",
    services: ["Website", "Mobile app", "Web app", "Online store", "Automation or integration", "Support and maintenance"],
    question: "Do you already have a website or system?",
    hint: "What should we build, who will use it, and what problem should it solve?",
    files: "A brief, wireframes or screenshots",
  },
  {
    name: "Writing, marketing and media",
    services: ["Content writing", "Copywriting", "Social media", "Advertising campaign", "SEO", "Public relations"],
    question: "Who is your audience?",
    hint: "What do you want to say or promote, and what result are you hoping for?",
    files: "A brief, past content or brand guide",
  },
  {
    name: "Photo, video and events",
    services: ["Photography", "Videography", "Video editing", "Event planning", "Event coverage"],
    question: "What date and location?",
    hint: "What is the occasion or project, and what do you want to receive?",
    files: "Mood board, venue photos or event programme",
  },
  {
    name: "Consulting and training",
    services: ["Consultation", "Training or workshop", "Coaching", "Research or audit", "Ongoing advice"],
    question: "How many people or how big is your team?",
    hint: "What do you need help with, and what would a good outcome look like?",
    files: "Background documents or an agenda",
  },
  {
    name: "Skilled trades and crafts",
    services: ["New item or build", "Repair", "Installation", "Maintenance", "Custom order"],
    question: "Where is the job or delivery location?",
    hint: "Describe the job, including sizes, materials or quantities if you know them.",
    files: "Photos of the item or space, sketches or measurements",
  },
  {
    name: "Agency or organisation",
    services: ["Design", "Development", "Marketing", "Media production", "Consulting"],
    question: "What is your role in your organisation?",
    hint: "Tell us about your goal, the scope of work and anything already in place.",
    files: "Project brief, terms of reference or brand guide",
  },
  {
    name: "Something else",
    services: ["New project", "Ongoing work", "Consultation"],
    question: "",
    hint: "What do you need done, and what would a good result look like?",
    files: "Anything that helps explain the job",
  },
]

export const BUDGET_MODES = [
  ["required", "Required"],
  ["optional", "Optional"],
  ["off", "Do not ask"],
]

export const FILE_MODES = [
  ["optional", "Optional"],
  ["required", "Required"],
  ["off", "Do not ask"],
]

export const workType = (name?: string | null) => WORK_TYPES.find((w) => w.name === name) ?? WORK_TYPES[WORK_TYPES.length - 1]

// One choice per line
export function toLines(value?: string | null) {
  return [...new Set((value || "").split("\n").map((line) => line.trim().slice(0, 80)).filter(Boolean))].slice(0, 12)
}

// Reads the request form settings submitted from onboarding or Settings
export function readWorkFields(formData: FormData) {
  const field = (name: string) => ((formData.get(name) as string) || "").trim()
  const type = workType(field("workType"))
  const services = toLines(field("services"))
  const mode = field("budgetMode")
  const files = field("fileMode")
  return {
    fileMode: FILE_MODES.some(([value]) => value === files) ? files : "optional",
    workType: type.name,
    services: (services.length ? services : type.services).join("\n"),
    extraQuestion: field("extraQuestion").slice(0, 120) || null,
    budgetMode: BUDGET_MODES.some(([value]) => value === mode) ? mode : "required",
    budgetOptions: toLines(field("budgetOptions")).join("\n") || null,
  }
}

export const TIMELINES = ["As soon as possible", "In 2 to 4 weeks", "In 1 to 3 months", "I'm flexible"]

export function budgetRanges(currency?: string | null) {
  const code = currency || "USD"
  const [low, mid, high] = code === "NGN" ? [150_000, 500_000, 1_500_000] : [500, 1_500, 5_000]
  const money = (n: number) =>
    new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: code,
      currencyDisplay: code === "NGN" ? "narrowSymbol" : "symbol",
      maximumFractionDigits: 0,
    }).format(n)
  return [
    `Under ${money(low)}`,
    `${money(low)} to ${money(mid)}`,
    `${money(mid)} to ${money(high)}`,
    `Over ${money(high)}`,
    "Not sure yet",
  ]
}

// Turns what a client typed into a safe web link, or null if it is not one
export function toWebLink(value: string) {
  const text = value.trim()
  const link = /^https?:\/\//i.test(text) ? text : `https://${text}`
  return /^https?:\/\/[^\s/]+\.[^\s]+$/i.test(link) ? link : null
}
