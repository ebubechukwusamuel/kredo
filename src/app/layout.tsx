import type { Metadata } from "next"
import Script from "next/script"
import "./globals.css"

const title = "Kredo: The Freelancer OS"
const description = "Proposals, invoices and receipts for freelancers and small teams. Free to use."
// The picture shown when a Kredo link is shared on WhatsApp and elsewhere
const images = [{ url: "/og.jpg", width: 1200, height: 630, alt: "Kredo. Get paid for your work." }]

export const metadata: Metadata = {
  metadataBase: new URL("https://kredo-gray.vercel.app"),
  title,
  description,
  openGraph: { title, description, images, siteName: "Kredo", type: "website" },
  twitter: { card: "summary_large_image", title, description, images },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="en"
      className="h-full antialiased"
    >
      <body className="min-h-full font-sans">
        {children}
        <script dangerouslySetInnerHTML={{ __html: `window.__KREDO_PROJECT__="kredo"` }} />
        <Script src="/tracker.js" strategy="afterInteractive" />
      </body>
    </html>
  )
}
