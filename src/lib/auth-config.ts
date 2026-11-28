import type { NextAuthConfig } from 'next-auth'
import Credentials from 'next-auth/providers/credentials'
import Google from 'next-auth/providers/google'
import { headers } from 'next/headers'
import { verifyPassword } from './auth'
import prisma from './db'
import { rateLimit } from './rate-limit'
import { verifyTotp } from './totp'

async function resolveStorefrontTenantId(): Promise<string | null> {
  const headersList = await headers()
  const identifier = headersList.get('x-tenant-identifier')
  const isCustom = headersList.get('x-tenant-custom-domain')
  if (!identifier) return null
  const tenant = await prisma.tenant.findFirst({
    where: isCustom ? { customDomain: identifier } : { slug: identifier },
    select: { id: true },
  })
  return tenant?.id || null
}

export const authConfig = {
  pages: {
    signIn: '/login',
  },
  providers: [
    ...(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
      ? [
          Google({
            clientId: process.env.GOOGLE_CLIENT_ID,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET,
          }),
        ]
      : []),
    Credentials({
      credentials: {
        email: {},
        password: {},
        totp: {},
      },
      async authorize(credentials) {
        const email = String((credentials as { email?: string })?.email || '')
          .trim()
          .toLowerCase()
        const password = String((credentials as { password?: string })?.password || '')
        const totp = String((credentials as { totp?: string })?.totp || '')
        if (!email || !password) return null
        if (!rateLimit(`login:${email}`, 8, 60_000)) return null

        const user = await prisma.user.findUnique({
          where: { email },
          include: {
            tenantUsers: { include: { tenant: true } },
          },
        })

        if (user && (await verifyPassword(password, user.password))) {
          if (user.twoFactorEnabled && user.twoFactorSecret) {
            if (!verifyTotp(user.twoFactorSecret, totp)) return null
          }
          return {
            id: user.id,
            email: user.email,
            name: user.name,
            role: user.role,
            tenants: user.tenantUsers.map((tu) => ({
              tenantId: tu.tenantId,
              tenantSlug: tu.tenant.slug,
              role: tu.role,
              permissions: tu.permissions || [],
            })),
          }
        }

        const tenantId = await resolveStorefrontTenantId()
        if (!tenantId) return null
        const customer = await prisma.customer.findFirst({
          where: { tenantId, email },
        })
        if (!customer?.password || !(await verifyPassword(password, customer.password))) {
          return null
        }
        return {
          id: customer.id,
          email: customer.email,
          name: `${customer.firstName} ${customer.lastName}`.trim(),
          role: 'CUSTOMER',
          tenants: [{ tenantId, tenantSlug: '', role: 'CUSTOMER', permissions: [] }],
        }
      },
    }),
  ],
  callbacks: {
    async signIn({ user, account }) {
      if (account?.provider !== 'google' || !user.email) return true
      const tenantId = await resolveStorefrontTenantId()
      if (!tenantId) return true
      const names = String(user.name || 'Müşteri').split(' ')
      await prisma.customer.upsert({
        where: { tenantId_email: { tenantId, email: user.email.toLowerCase() } },
        update: {},
        create: {
          tenantId,
          email: user.email.toLowerCase(),
          firstName: names[0] || 'Müşteri',
          lastName: names.slice(1).join(' ') || '',
        },
      })
      return true
    },
    async jwt({ token, user, account }) {
      if (user && user.id) {
        token.id = user.id
        token.role = user.role || (account?.provider === 'google' ? 'CUSTOMER' : '')
        token.tenants = user.tenants || []
      }
      return token
    },
    async session({ session, token }) {
      if (token && session.user) {
        session.user.id = token.id as string
        session.user.role = (token.role as string) || 'CUSTOMER'
        session.user.tenants = token.tenants as any[]
      }
      return session
    },
  },
} satisfies NextAuthConfig
