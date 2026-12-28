// What clients may attach to a project request
export const FILE_TYPES: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
  pdf: "application/pdf",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xls: "application/vnd.ms-excel",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ppt: "application/vnd.ms-powerpoint",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  txt: "text/plain",
}

export const FILE_ACCEPT = Object.keys(FILE_TYPES).map((ext) => `.${ext}`).join(",")
export const MAX_FILES = 4
export const MAX_TOTAL_BYTES = 4 * 1024 * 1024
// Keeps one public page from filling the database
export const MAX_STORED_BYTES_PER_USER = 100 * 1024 * 1024

export const fileType = (name: string) => FILE_TYPES[name.split(".").pop()?.toLowerCase() ?? ""]

export const formatSize = (bytes: number) =>
  bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`
