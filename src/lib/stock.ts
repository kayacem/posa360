import type { Prisma, PrismaClient } from '@prisma/client'

export async function reserveStock(
  tx: Prisma.TransactionClient | PrismaClient,
  tenantId: string,
  orderId: string,
  items: Array<{ productId: string; variantId?: string | null; quantity: number; name: string }>
) {
  for (const item of items) {
    if (item.variantId) {
      const updated = await tx.productVariant.updateMany({
        where: { id: item.variantId, productId: item.productId, stock: { gte: item.quantity } },
        data: { stock: { decrement: item.quantity } },
      })
      if (updated.count !== 1) {
        throw new Error(`${item.name} stoğu yetersiz`)
      }
    } else {
      const updated = await tx.product.updateMany({
        where: { id: item.productId, tenantId, stock: { gte: item.quantity } },
        data: { stock: { decrement: item.quantity } },
      })
      if (updated.count !== 1) {
        throw new Error(`${item.name} stoğu yetersiz`)
      }
    }
    await tx.stockMovement.create({
      data: {
        tenantId,
        productId: item.productId,
        variantId: item.variantId || null,
        quantity: -item.quantity,
        kind: 'RESERVE',
        orderId,
        note: 'Sipariş rezervasyonu',
      },
    })
  }
}

export async function releaseStock(
  tx: Prisma.TransactionClient | PrismaClient,
  tenantId: string,
  orderId: string,
  items: Array<{ productId: string; variantId?: string | null; quantity: number }>
) {
  for (const item of items) {
    if (item.variantId) {
      await tx.productVariant.updateMany({
        where: { id: item.variantId, productId: item.productId },
        data: { stock: { increment: item.quantity } },
      })
    } else {
      await tx.product.updateMany({
        where: { id: item.productId, tenantId },
        data: { stock: { increment: item.quantity } },
      })
    }
    await tx.stockMovement.create({
      data: {
        tenantId,
        productId: item.productId,
        variantId: item.variantId || null,
        quantity: item.quantity,
        kind: 'RELEASE',
        orderId,
        note: 'Sipariş iptal / iade',
      },
    })
  }
}
