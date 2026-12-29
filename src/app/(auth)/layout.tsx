import { NoZoom } from "@/components/no-zoom"
import { appViewport } from "@/lib/app-viewport"
export const viewport = appViewport

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <>
      <NoZoom />
      {children}
    </>
  )
}
