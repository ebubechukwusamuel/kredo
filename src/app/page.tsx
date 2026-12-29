import { redirect } from "next/navigation"
import { auth } from "@/lib/auth"
import { LandingNav } from "@/components/landing/nav"
import { Hero } from "@/components/landing/hero"
import { Features } from "@/components/landing/features"
import { Panels } from "@/components/landing/panels"
import { LandingFooter } from "@/components/landing/footer"
import { StackItem } from "@/components/landing/stack"
import { Reviews } from "@/components/landing/reviews"
import "@fontsource-variable/inter-tight"
import "@fontsource/instrument-serif/400-italic.css"
import "./home.css"

export default async function LandingPage() {
  const session = await auth()
  if (session?.user) redirect("/dashboard")

  return (
    <div className="kh">
      <LandingNav />
      <div className="kh-pile">
        <StackItem pinAt={0}><Hero /></StackItem>
        <span id="features" className="kh-anchor" />
        <StackItem pinAt={0}><Features /></StackItem>
        <Panels />
        <Reviews />
        <StackItem><LandingFooter year={new Date().getFullYear()} /></StackItem>
      </div>
    </div>
  )
}
