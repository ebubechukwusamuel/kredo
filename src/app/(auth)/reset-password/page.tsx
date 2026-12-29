import type { Metadata } from "next"
import { ResetForm } from "./reset-form"

export const metadata: Metadata = { title: "Choose a new password", referrer: "no-referrer", robots: { index: false } }

export default async function ResetPasswordPage(props: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await props.searchParams
  return <ResetForm token={token ?? ""} />
}
