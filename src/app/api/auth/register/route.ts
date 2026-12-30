import { NextResponse } from "next/server"
import { hash } from "bcryptjs"
import { prisma } from "@/lib/db"
import { signIn } from "@/lib/auth"
import { isAdminEmail } from "@/lib/admin-email"
import { findByEmail } from "@/lib/find-user"

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const { name, password } = body
    const email = String(body.email ?? "").trim().toLowerCase()

    if (!name || !email || !password) {
      return NextResponse.json(
        { error: "All fields are required" },
        { status: 400 },
      )
    }

    if (password.length < 8) {
      return NextResponse.json(
        { error: "Password must be at least 8 characters" },
        { status: 400 },
      )
    }

    const existing = await findByEmail(email)
    // The admin address can never be taken by signing up
    if (existing || isAdminEmail(email)) {
      return NextResponse.json(
        { error: "An account with this email already exists" },
        { status: 409 },
      )
    }

    const passwordHash = await hash(password, 12)

    await prisma.user.create({
      data: { name, email, password: passwordHash },
    })

    await signIn("credentials", { email, password, redirect: false })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Registration error:", error)
    return NextResponse.json(
      { error: "Something went wrong" },
      { status: 500 },
    )
  }
}
