export function daysRemaining(tenant: {
  trialEndsAt: Date | null
  nextPaymentDue: Date | null
  status: string
}): { days: number; label: string; until: Date | null } {
  const until = tenant.nextPaymentDue || tenant.trialEndsAt
  if (!until) return { days: 0, label: 'Tarih yok', until: null }
  const days = Math.ceil((until.getTime() - Date.now()) / 86400000)
  if (tenant.status === 'TRIAL' && tenant.trialEndsAt && (!tenant.nextPaymentDue || tenant.trialEndsAt <= (tenant.nextPaymentDue || tenant.trialEndsAt))) {
    return { days, label: days > 0 ? `Deneme: ${days} gün` : 'Deneme bitti', until }
  }
  return { days, label: days > 0 ? `${days} gün kaldı` : 'Süre doldu', until }
}
