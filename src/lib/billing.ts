import { subscriptionOf } from '@/lib/subscription'

/** Panel header label + days left. Kept for existing callers; logic lives in subscription.ts. */
export function daysRemaining(tenant: {
  trialEndsAt: Date | null
  nextPaymentDue: Date | null
  status: string
}): { days: number; label: string; until: Date | null } {
  const sub = subscriptionOf(tenant)
  return { days: sub.daysLeft, label: sub.label, until: sub.until }
}
