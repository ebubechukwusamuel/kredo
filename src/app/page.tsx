import { redirect } from "next/navigation"
import { auth } from "@/lib/auth"
import { LandingNav } from "@/components/landing/nav"
import { Hero } from "@/components/landing/hero"
import { Features } from "@/components/landing/features"
import { Panels } from "@/components/landing/panels"
import { LandingFooter } from "@/components/landing/footer"
import "@fontsource-variable/inter-tight"
import "@fontsource/instrument-serif/400-italic.css"
import "./home.css"

export default async function LandingPage() {
  const session = await auth()
  if (session?.user) redirect("/dashboard")

  return (
    <div className="kh">
      <LandingNav />
      <main>
        <Hero />
        <Features />
        <Panels />
      </main>
      <LandingFooter year={new Date().getFullYear()} />
    </div>
  )
}
