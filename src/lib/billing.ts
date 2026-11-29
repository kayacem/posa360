export function daysRemaining(tenant: {
  trialEndsAt: Date | null
  nextPaymentDue: Date | null
  status: string
}): { days: number; label: string; until: Date | null } {
  const until = tenant.nextPaymentDue
  if (!until) return { days: 0, label: 'Plan yok', until: null }
  const days = Math.ceil((until.getTime() - Date.now()) / 86400000)
  if (days > 0) return { days, label: `${days} gün kaldı`, until }
  return { days, label: 'Süre doldu', until }
}
