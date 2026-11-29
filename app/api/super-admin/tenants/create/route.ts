import { NextRequest, NextResponse } from 'next/server'
import { randomBytes } from 'crypto'
import { auth } from '@/lib/next-auth'
import prisma from '@/lib/db'
import { hashPassword } from '@/lib/auth'
import { RESERVED_SIGNUP_SLUGS } from '@/lib/platform'
import { ALL_STAFF_PERMISSIONS } from '@/lib/permissions'
import { periodLabel } from '@/lib/saas-billing'
import { trialEndsFrom } from '@/lib/subscription'

function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ş/g, 's')
    .replace(/ı/g, 'i')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export async function POST(req: NextRequest) {
  try {
    const session = await auth()
    if (!session || session.user.role !== 'SUPER_ADMIN') {
      return NextResponse.json({ error: 'Yetkisiz' }, { status: 401 })
    }

    const body = await req.json()
    const name = String(body.name || '').trim()
    const email = String(body.contactEmail || body.email || '').trim().toLowerCase()
    const contactPerson = String(body.contactPerson || name).trim()
    const contactPhone = String(body.contactPhone || body.phone || '').trim()
    let slug = slugify(String(body.slug || name))
    const planSlug = String(body.plan || 'baslangic').trim().toLowerCase()
    const leadId = String(body.leadId || '').trim() || null
    const password = String(body.password || '').trim() || randomBytes(6).toString('base64url')

    if (!name || !email || !slug) {
      return NextResponse.json({ error: 'Mağaza adı, slug ve e-posta gerekli' }, { status: 400 })
    }
    if (!/^[a-z0-9-]+$/.test(slug) || RESERVED_SIGNUP_SLUGS.has(slug)) {
      return NextResponse.json({ error: 'Geçersiz subdomain' }, { status: 400 })
    }

    const plan =
      (await prisma.plan.findUnique({ where: { slug: planSlug } })) ||
      (await prisma.plan.findFirst({ where: { isActive: true }, orderBy: { sortOrder: 'asc' } }))
    if (!plan) return NextResponse.json({ error: 'Plan yok' }, { status: 400 })

    if (await prisma.tenant.findUnique({ where: { slug } })) {
      return NextResponse.json({ error: 'Bu subdomain kullanımda' }, { status: 409 })
    }
    if (await prisma.user.findUnique({ where: { email } })) {
      return NextResponse.json({ error: 'Bu e-posta zaten kayıtlı' }, { status: 409 })
    }

    const lead = leadId ? await prisma.lead.findUnique({ where: { id: leadId } }) : null
    const now = new Date()
    const interval = (lead?.billingInterval === 'yearly' ? 'yearly' : 'monthly') as 'monthly' | 'yearly'
    const paid = lead?.paymentStatus === 'PAID'
    // Paid application → its paid period. Otherwise every new business starts with the
    // free trial (all products open) and pays before it ends.
    const nextPaymentDue = paid && lead?.planEndsAt ? lead.planEndsAt : null
    const trialEndsAt = nextPaymentDue ? null : trialEndsFrom(now)
    const monthlyFee = interval === 'yearly' ? plan.yearlyPrice / 12 : plan.monthlyPrice
    const hashed = await hashPassword(password)

    const result = await prisma.$transaction(async (tx) => {
      const tenant = await tx.tenant.create({
        data: {
          name,
          slug,
          customDomain: String(body.customDomain || '').trim() || null,
          status: 'ACTIVE',
          plan: plan.slug,
          companyName: String(body.companyName || lead?.company || name),
          contactPerson,
          contactEmail: email,
          contactPhone: contactPhone || lead?.phone || null,
          taxNumber: String(body.taxNumber || '').trim() || null,
          monthlyFee,
          maxProducts: plan.maxProducts,
          maxOrders: plan.maxOrders,
          maxStaff: plan.maxStaff,
          trialEndsAt,
          billingInterval: interval,
          nextPaymentDue,
          lastPaymentDate: paid ? lead?.paidAt || now : null,
          lastPaymentStatus: paid ? 'PAID' : 'PENDING',
          platformSslStatus: 'pending',
        },
      })

      await tx.user.create({
        data: {
          email,
          name: contactPerson,
          password: hashed,
          role: 'TENANT_OWNER',
          tenantUsers: {
            create: {
              tenantId: tenant.id,
              role: 'TENANT_OWNER',
              permissions: [...ALL_STAFF_PERMISSIONS],
            },
          },
        },
      })

      if (paid) {
        await tx.tenantPayment.create({
          data: {
            tenantId: tenant.id,
            period: periodLabel(now),
            amount: lead?.amount || monthlyFee,
            status: 'PAID',
            paidAt: lead?.paidAt || now,
            dueDate: nextPaymentDue || now,
            notes: 'Başvuru ödemesi',
          },
        })
      }

      if (lead) {
        await tx.lead.update({
          where: { id: lead.id },
          data: { tenantId: tenant.id, status: 'PROVISIONED' },
        })
      }

      return tenant
    })

    return NextResponse.json({
      success: true,
      tenantId: result.id,
      slug: result.slug,
      email,
      password,
      nextPaymentDue,
      trialEndsAt,
    })
  } catch (error) {
    console.error('tenant create', error)
    return NextResponse.json({ error: 'Kurulum başarısız' }, { status: 500 })
  }
}
