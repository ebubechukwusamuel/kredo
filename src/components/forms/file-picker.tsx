"use client"

import { useState } from "react"
import { Paperclip, X } from "lucide-react"
import { FILE_ACCEPT, fileType, formatSize, MAX_FILES, MAX_TOTAL_BYTES } from "@/lib/files"

// Phone photos are often several MB each, so shrink them before sending
export async function shrink(file: File) {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size < 600 * 1024) return file
  try {
    const image = await createImageBitmap(file)
    const scale = Math.min(1, 2000 / Math.max(image.width, image.height))
    const canvas = document.createElement("canvas")
    canvas.width = Math.round(image.width * scale)
    canvas.height = Math.round(image.height * scale)
    const context = canvas.getContext("2d")!
    context.fillStyle = "#fff"
    context.fillRect(0, 0, canvas.width, canvas.height)
    context.drawImage(image, 0, 0, canvas.width, canvas.height)
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", 0.82))
    if (!blob || blob.size >= file.size) return file
    return new File([blob], file.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" })
  } catch {
    return file
  }
}

export function FilePicker({ files, onChange }: { files: File[]; onChange: (files: File[]) => void }) {
  const [problem, setProblem] = useState<string | null>(null)
  const [working, setWorking] = useState(false)

  async function add(event: React.ChangeEvent<HTMLInputElement>) {
    const picked = [...(event.target.files ?? [])]
    event.target.value = ""
    setProblem(null)
    setWorking(true)
    const next = [...files]
    for (const original of picked) {
      if (!fileType(original.name)) {
        setProblem(`${original.name} is not a supported type.`)
        continue
      }
      const file = await shrink(original)
      if (next.length >= MAX_FILES) setProblem(`You can add up to ${MAX_FILES} files.`)
      else if (next.reduce((sum, f) => sum + f.size, file.size) > MAX_TOTAL_BYTES)
        setProblem(`${original.name} is too big. Files can total 4 MB. For larger ones, paste a link above.`)
      else next.push(file)
    }
    onChange(next)
    setWorking(false)
  }

  return (
    <div className="space-y-2">
      <label className="flex cursor-pointer flex-col items-center gap-1 rounded-xl border border-dashed border-white/20 bg-black/25 px-4 py-6 text-center transition hover:border-[var(--brand)] focus-within:ring-2 focus-within:ring-[var(--brand)]">
        <Paperclip className="h-5 w-5 text-white/60" />
        <span className="text-sm font-medium text-white">{working ? "Adding..." : "Add documents or images"}</span>
        <span className="text-xs text-white/45">Photos, PDF, Word, Excel or PowerPoint. Up to {MAX_FILES} files, 4 MB in total.</span>
        <input id="files" type="file" multiple accept={FILE_ACCEPT} onChange={add} disabled={working} className="sr-only" />
      </label>

      {files.map((file, i) => (
        <div key={`${file.name}-${i}`} className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2">
          <span className="min-w-0 flex-1 truncate text-sm text-white/85">{file.name}</span>
          <span className="shrink-0 text-xs text-white/45">{formatSize(file.size)}</span>
          <button type="button" aria-label={`Remove ${file.name}`} onClick={() => onChange(files.filter((_, n) => n !== i))} className="-mr-2 rounded-lg p-2 text-white/60 hover:text-white">
            <X className="h-4 w-4" />
          </button>
        </div>
      ))}

      {problem && <p role="alert" className="text-sm text-amber-300">{problem}</p>}
    </div>
  )
}
