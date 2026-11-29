/**
 * POSA360 central subscription: one package opens every product.
 *
 * A tenant (işletme) has exactly one subscription. Its state decides whether the
 * merchant panel and every product (E-ticaret, stok, fatura, muhasebe, adisyon,
 * QR menü, randevu, konaklama, yönetim, …) can be used. Products never keep their
 * own trial or payment state; they ask this module.
 */
import prisma from '@/lib/db'
import type { WorkspaceAppId } from '@/lib/workspace-apps'

export const TRIAL_DAYS = 15

/** Days after the due date during which everything still works (payment reminder only). */
export const GRACE_DAYS = 3

export const ALL_PRODUCTS: WorkspaceAppId[] = [
  'eticaret',
  'stok',
  'fatura',
  'muhasebe',
  'adisyon',
  'qrmenu',
  'pazaryeri',
  'randevu',
  'konaklama',
  'yonetim',
  'seo',
]

export type SubscriptionState =
  /** Free trial running */
  | 'trial'
  /** Paid (or set active by super admin) and not yet due */
  | 'active'
  /** Due date passed, still inside GRACE_DAYS */
  | 'grace'
  /** Trial or paid period over: panel is locked until payment */
  | 'expired'
  /** Super admin suspended the tenant */
  | 'suspended'
  /** Legacy tenant with no dates at all: left open, super admin should set a plan */
  | 'none'

export type SubscriptionInput = {
  status: string
  trialEndsAt: Date | null
  nextPaymentDue: Date | null
  lastPaymentStatus?: string | null
}

export type Subscription = {
  state: SubscriptionState
  /** End of the current trial or paid period */
  until: Date | null
  /** Whole days left until `until` (negative once passed) */
  daysLeft: number
  /** Short Turkish label for the panel header */
  label: string
  /** false → panel locked, write APIs refused */
  usable: boolean
}

const DAY = 86_400_000

function daysBetween(until: Date, now: Date) {
  return Math.ceil((until.getTime() - now.getTime()) / DAY)
}

export function trialEndsFrom(from = new Date()) {
  return new Date(from.getTime() + TRIAL_DAYS * DAY)
}

export function subscriptionOf(tenant: SubscriptionInput, now = new Date()): Subscription {
  if (tenant.status === 'SUSPENDED' || tenant.status === 'CANCELLED') {
    return { state: 'suspended', until: null, daysLeft: 0, label: 'Hesap durduruldu', usable: false }
  }

  const trial = tenant.trialEndsAt
  const due = tenant.nextPaymentDue

  if (due && due.getTime() > now.getTime()) {
    const days = daysBetween(due, now)
    return { state: 'active', until: due, daysLeft: days, label: `${days} gün kaldı`, usable: true }
  }

  if (trial && trial.getTime() > now.getTime()) {
    const days = daysBetween(trial, now)
    return { state: 'trial', until: trial, daysLeft: days, label: `Deneme: ${days} gün kaldı`, usable: true }
  }

  // Latest end date wins when both exist (e.g. trial converted to a paid period that has now lapsed).
  const ended = [trial, due].filter((d): d is Date => Boolean(d)).sort((a, b) => b.getTime() - a.getTime())[0]
  if (!ended) {
    return { state: 'none', until: null, daysLeft: 0, label: 'Plan yok', usable: true }
  }

  const days = daysBetween(ended, now)
  const wasPaid = Boolean(due && (!trial || due.getTime() >= trial.getTime()))
  if (wasPaid && now.getTime() - ended.getTime() < GRACE_DAYS * DAY) {
    return { state: 'grace', until: ended, daysLeft: days, label: 'Ödeme günü geçti', usable: true }
  }
  return {
    state: 'expired',
    until: ended,
    daysLeft: days,
    label: wasPaid ? 'Süre doldu' : 'Deneme bitti',
    usable: false,
  }
}

/** Products a plan opens. An empty list means every product (current POSA360 rule). */
export function planProducts(plan: { products?: string[] | null } | null | undefined): WorkspaceAppId[] {
  const list = (plan?.products || []).filter((p): p is WorkspaceAppId =>
    (ALL_PRODUCTS as string[]).includes(p)
  )
  return list.length ? list : [...ALL_PRODUCTS]
}

export type TenantAccess = Subscription & { products: WorkspaceAppId[]; planSlug: string }

export async function tenantAccess(tenantId: string, now = new Date()): Promise<TenantAccess | null> {
  const tenant = await prisma.tenant.findUnique({
    where: { id: tenantId },
    select: { status: true, trialEndsAt: true, nextPaymentDue: true, lastPaymentStatus: true, plan: true },
  })
  if (!tenant) return null
  const plan = await prisma.plan.findUnique({ where: { slug: tenant.plan }, select: { products: true } })
  const sub = subscriptionOf(tenant, now)
  return { ...sub, products: sub.usable ? planProducts(plan) : [], planSlug: tenant.plan }
}

export class SubscriptionError extends Error {
  constructor(public readonly access: Subscription) {
    super('SUBSCRIPTION_EXPIRED')
  }
}

/** Throws SubscriptionError when the tenant's trial / paid period is over. */
export async function assertTenantUsable(tenantId: string, product?: WorkspaceAppId) {
  const access = await tenantAccess(tenantId)
  if (!access) throw new Error('FORBIDDEN')
  if (!access.usable) throw new SubscriptionError(access)
  if (product && !access.products.includes(product)) throw new SubscriptionError(access)
  return access
}

export function subscriptionExpiredResponse() {
  return Response.json(
    { error: 'Deneme ya da paket süreniz doldu. Devam etmek için Ayarlar > Abonelik bölümünden ödeme yapın.' },
    { status: 402 }
  )
}
