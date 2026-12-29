import NextAuth from "next-auth"
import Credentials from "next-auth/providers/credentials"
import { PrismaAdapter } from "@auth/prisma-adapter"
import { compare } from "bcryptjs"
import { prisma } from "./db"
import { findByEmail } from "./find-user"
import { logActivity } from "./log"
import { isAdminEmail } from "./admin-email"

export const { handlers, signIn, signOut, auth } = NextAuth({
  adapter: PrismaAdapter(prisma),
  session: { strategy: "jwt" },
  pages: { signIn: "/login", newUser: "/onboarding" },
  providers: [
    Credentials({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null

        const user = await findByEmail(credentials.email as string)

        if (!user || !user.password || user.suspendedAt) return null

        // The admin account locks for 15 minutes after 8 wrong passwords, against guessing
        const admin = isAdminEmail(user.email)
        if (admin) {
          const misses = await prisma.activity.count({ where: { userId: user.id, type: "admin-failed", createdAt: { gt: new Date(Date.now() - 900_000) } } })
          if (misses >= 8) return null
        }

        const isValid = await compare(
          credentials.password as string,
          user.password,
        )
        if (!isValid) {
          if (admin) await logActivity(user.id, "admin-failed", "Wrong password on the admin account")
          return null
        }

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          image: user.image,
        }
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id
        delete token.picture
      }
      return token
    },
    async session({ session, token }) {
      if (session.user && token.id) {
        // Checked on every request, so suspending or deleting takes effect at once
        const account = await prisma.user.findUnique({
          where: { id: token.id as string },
          select: { suspendedAt: true, lastSeenAt: true },
        })
        if (!account || account.suspendedAt) {
          session.user = undefined as never
          return session
        }
        session.user.id = token.id as string
        if (!account.lastSeenAt || Date.now() - account.lastSeenAt.getTime() > 300_000) {
          await prisma.user.updateMany({ where: { id: token.id as string }, data: { lastSeenAt: new Date() } })
        }
      }
      return session
    },
  },
  events: {
    async signIn({ user }) {
      if (user.id) await logActivity(user.id, "login", "Signed in")
    },
  },
})
