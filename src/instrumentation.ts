/** Keeps a note of server crashes for the admin's health page. */
export async function onRequestError(error: unknown, request: { path: string; method: string }) {
  if (process.env.NEXT_RUNTIME !== "nodejs") return
  const { logError } = await import("@/lib/log")
  // No query string: it can hold private reset links
  await logError(`${request.method} ${request.path.split("?")[0]}`, error)
}
