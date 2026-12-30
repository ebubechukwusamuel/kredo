import { requireAdmin } from "@/lib/admin"
import { PasswordForm } from "@/components/forms/password-form"

export default async function AdminAccount() {
  const admin = await requireAdmin()
  return (
    <section className="ad-card">
      <header><h2>Password</h2></header>
      <p className="ad-note">You sign in as {admin.email}.</p>
      <PasswordForm />
    </section>
  )
}
