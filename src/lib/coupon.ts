import prisma from '@/lib/db'

export async function applyCoupon(tenantId: string, code: string, subtotal: number) {
  const coupon = await prisma.coupon.findFirst({
    where: { tenantId, code: code.trim().toUpperCase(), isActive: true },
  })
  if (!coupon) return { ok: false as const, error: 'Kupon bulunamadı' }
  const now = new Date()
  if (coupon.startsAt && coupon.startsAt > now) return { ok: false as const, error: 'Kupon henüz başlamadı' }
  if (coupon.endsAt && coupon.endsAt < now) return { ok: false as const, error: 'Kupon süresi doldu' }
  if (coupon.usageLimit != null && coupon.usageCount >= coupon.usageLimit) {
    return { ok: false as const, error: 'Kupon kullanım limiti doldu' }
  }
  if (coupon.minOrderAmount != null && subtotal < coupon.minOrderAmount) {
    return { ok: false as const, error: `Minimum sepet tutarı ${coupon.minOrderAmount}` }
  }
  let discount = coupon.type === 'percentage' ? (subtotal * coupon.value) / 100 : coupon.value
  if (coupon.maxDiscountAmount != null) discount = Math.min(discount, coupon.maxDiscountAmount)
  discount = Math.min(discount, subtotal)
  return { ok: true as const, coupon, discount: Math.round(discount * 100) / 100 }
}
