import { redirect } from "next/navigation"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { SettingsForm } from "@/components/forms/settings-form"
import { BrandForm } from "@/components/forms/brand-form"
import { RequestFormSettings } from "@/components/forms/request-form-settings"
import { DesignPicker } from "@/components/invoice/design-picker"
import { SAMPLE_INVOICE } from "@/lib/invoice-templates"
import { PasswordForm } from "@/components/forms/password-form"
import { Settings, User, Palette, Lock } from "lucide-react"
import { AlertSettings } from "@/components/forms/alert-settings"

export default async function SettingsPage() {
  const session = await auth()
  if (!session?.user) redirect("/login")

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
  })

  if (!user) redirect("/login")

  return (
    <div className="page-shell page-stack max-w-4xl">
      {/* Ambient glow */}
      <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute -top-[10%] right-[0%] h-[300px] w-[300px] rounded-full bg-blue-600/6 blur-[100px]" />
      </div>

      {/* Page Header */}
      <div className="page-header">
        <div>
        <div className="page-kicker">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/8 border border-white/10">
            <Settings className="h-3.5 w-3.5 text-white/60" />
          </div>
          Preferences
        </div>
        <h1 className="page-title mt-3">Settings</h1>
        <p className="page-description">Manage your profile, brand, and payment details.</p>
        </div>
      </div>

      {/* Profile Section */}
      <section className="app-panel overflow-hidden rounded-2xl">
        <div className="flex items-center gap-3 border-b border-white/[0.06] px-6 py-4">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-500/10 border border-blue-500/20">
            <User className="h-4 w-4 text-blue-400" />
          </div>
          <div>
            <h2 className="font-heading text-sm font-semibold text-white">Profile</h2>
            <p className="text-xs text-white/40">Your personal and business information</p>
          </div>
        </div>
        <div className="p-6">
          <SettingsForm user={user} />
        </div>
      </section>

      {/* Brand & Payments Section */}
      <section className="app-panel overflow-hidden rounded-2xl">
        <div className="flex items-center gap-3 border-b border-white/[0.06] px-6 py-4">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-500/10 border border-blue-500/20">
            <Palette className="h-4 w-4 text-blue-400" />
          </div>
          <div>
            <h2 className="font-heading text-sm font-semibold text-white">Brand & Payments</h2>
            <p className="text-xs text-white/40">
              Set up your public page, brand colors, and bank details
            </p>
          </div>
        </div>
        <div className="p-6">
          <BrandForm user={user} />
        </div>
      </section>

      {/* Invoice design Section */}
      <section className="app-panel overflow-hidden rounded-2xl">
        <div className="border-b border-white/[0.06] px-6 py-4">
          <h2 className="font-heading text-sm font-semibold text-white">Invoice design</h2>
          <p className="text-xs text-white/40">The template and colour your clients see. You can change them on any invoice too.</p>
        </div>
        <div className="p-4 sm:p-6">
          <DesignPicker
            template={user.invoiceTemplate}
            color={user.brandColor}
            data={{
              ...SAMPLE_INVOICE,
              currency: user.currency,
              from: { name: user.brandName || user.name || "Your Business", logoUrl: user.logoUrl, company: user.company ?? "", email: user.email, phone: user.phone ?? "", address: user.address ?? "" },
            }}
          />
        </div>
      </section>

      <section className="app-panel overflow-hidden rounded-2xl">
        <div className="border-b border-white/[0.06] px-6 py-4">
          <h2 className="font-heading text-sm font-semibold text-white">Alerts and reminders</h2>
          <p className="text-xs text-white/40">What you hear about, and what clients are reminded of</p>
        </div>
        <div className="p-6">
          <AlertSettings remindersOn={user.remindersOn} />
        </div>
      </section>

      {/* Request form Section */}
      <section className="app-panel overflow-hidden rounded-2xl">
        <div className="border-b border-white/[0.06] px-6 py-4">
          <h2 className="font-heading text-sm font-semibold text-white">Request Form</h2>
          <p className="text-xs text-white/40">What clients are asked on your public page</p>
        </div>
        <div className="p-6">
          <RequestFormSettings user={user} />
        </div>
      </section>

      {/* Password Section */}
      {user.password && (
        <section className="app-panel overflow-hidden rounded-2xl">
          <div className="flex items-center gap-3 border-b border-white/[0.06] px-6 py-4">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-500/10 border border-blue-500/20">
              <Lock className="h-4 w-4 text-blue-400" />
            </div>
            <div>
              <h2 className="font-heading text-sm font-semibold text-white">Password</h2>
              <p className="text-xs text-white/40">Update your login password</p>
            </div>
          </div>
          <div className="p-6">
            <PasswordForm />
          </div>
        </section>
      )}
    </div>
  )
}
