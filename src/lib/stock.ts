import type { Prisma, PrismaClient } from '@prisma/client'
import prisma from '@/lib/db'
import { notifyOrder } from '@/lib/notify'

export const IN_KINDS = ['PURCHASE', 'PRODUCTION_IN', 'CUSTOMER_RETURN', 'COUNT_PLUS', 'OPENING', 'TRANSFER_IN', 'RELEASE'] as const
export const OUT_KINDS = ['SALE', 'SUPPLIER_RETURN', 'WASTE', 'COUNT_MINUS', 'CONSUMPTION', 'TRANSFER_OUT', 'RESERVE'] as const

export type MoveKind =
  | (typeof IN_KINDS)[number]
  | (typeof OUT_KINDS)[number]
  | 'SHIP'
  | 'REVERSAL'

type Tx = Prisma.TransactionClient | PrismaClient

export type MoveInput = {
  tenantId: string
  productId: string
  variantId?: string | null
  warehouseId: string
  toWarehouseId?: string | null
  quantity: number
  kind: MoveKind
  note?: string
  orderId?: string
  documentNo?: string
  userId?: string
  unitCost?: number
  extraCost?: number
  fxRate?: number
  lotCode?: string
  expiryDate?: Date | null
  serial?: string
  reversedOfId?: string
  skipAlerts?: boolean
}

function variantKey(id?: string | null) {
  return id || ''
}

export async function defaultWarehouse(tenantId: string, preferredId?: string | null) {
  if (preferredId) {
    const row = await prisma.warehouse.findFirst({ where: { id: preferredId, tenantId, isActive: true } })
    if (row) return row
  }
  return prisma.warehouse.findFirst({
    where: { tenantId, isActive: true },
    orderBy: { createdAt: 'asc' },
  })
}

export async function getSettings(tenantId: string) {
  return (
    (await prisma.stockSetting.findUnique({ where: { tenantId } })) ||
    (await prisma.stockSetting.create({ data: { tenantId } }))
  )
}

async function lockBalance(
  tx: Tx,
  tenantId: string,
  warehouseId: string,
  productId: string,
  variantId: string
) {
  const existing = await tx.stockBalance.findUnique({
    where: { warehouseId_productId_variantId: { warehouseId, productId, variantId } },
  })
  if (existing) return existing
  try {
    return await tx.stockBalance.create({
      data: { tenantId, warehouseId, productId, variantId },
    })
  } catch {
    return tx.stockBalance.findUniqueOrThrow({
      where: { warehouseId_productId_variantId: { warehouseId, productId, variantId } },
    })
  }
}

function available(row: { onHand: number; reserved: number }) {
  return row.onHand - row.reserved
}

async function applyFifo(tx: Tx, input: MoveInput, qtyOut: number, method: string) {
  if (qtyOut <= 0) return 0
  const lots = await tx.stockLot.findMany({
    where: {
      tenantId: input.tenantId,
      warehouseId: input.warehouseId,
      productId: input.productId,
      variantId: input.variantId || null,
      qty: { gt: 0 },
    },
    orderBy: method === 'LIFO' ? [{ createdAt: 'desc' }] : [{ expiryDate: 'asc' }, { createdAt: 'asc' }],
  })
  let left = qtyOut
  let cost = 0
  for (const lot of lots) {
    if (left <= 0) break
    const take = Math.min(lot.qty, left)
    await tx.stockLot.update({ where: { id: lot.id }, data: { qty: { decrement: take } } })
    cost += take * lot.unitCost
    left -= take
  }
  return qtyOut ? cost / qtyOut : 0
}

async function raiseAlerts(tenantId: string, productId: string, warehouseId: string) {
  const [product, setting, balance] = await Promise.all([
    prisma.product.findUnique({ where: { id: productId } }),
    getSettings(tenantId),
    prisma.stockBalance.findFirst({ where: { tenantId, productId, warehouseId } }),
  ])
  if (!product || !balance) return
  const avail = available(balance)
  const messages: Array<{ kind: string; message: string }> = []
  if (avail <= 0) messages.push({ kind: 'OUT', message: `${product.name} stok bitti` })
  else if (avail <= (product.lowStockThreshold ?? product.minStock ?? 0) || avail <= product.safetyStock) {
    messages.push({ kind: 'CRITICAL', message: `${product.name} kritik stok (${avail})` })
  }
  if (product.maxStock && avail > product.maxStock) {
    messages.push({ kind: 'OVERSTOCK', message: `${product.name} fazla stok (${avail})` })
  }
  for (const row of messages) {
    await prisma.stockAlert.create({
      data: { tenantId, productId, warehouseId, kind: row.kind, message: row.message },
    })
    const text = row.message
    if (setting.notifyEmail) {
      await notifyOrder(tenantId, { to: setting.notifyEmail, subject: row.kind, body: text })
    }
    if (setting.telegramChatId.includes('|')) {
      const [token, chatId] = setting.telegramChatId.split('|')
      await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chat_id: chatId, text }),
      }).catch(() => null)
    }
    if (setting.whatsappTo) {
      await notifyOrder(tenantId, { to: setting.whatsappTo, subject: row.kind, body: text })
    }
  }
}

async function syncProductStock(tx: Tx, tenantId: string, productId: string, variantId?: string | null) {
  const sums = await tx.stockBalance.aggregate({
    where: { tenantId, productId, variantId: variantKey(variantId) },
    _sum: { onHand: true, reserved: true },
  })
  const avail = (sums._sum.onHand || 0) - (sums._sum.reserved || 0)
  if (variantId) {
    await tx.productVariant.updateMany({ where: { id: variantId, productId }, data: { stock: Math.max(0, avail) } })
  }
  const all = await tx.stockBalance.aggregate({
    where: { tenantId, productId },
    _sum: { onHand: true, reserved: true },
  })
  await tx.product.updateMany({
    where: { id: productId, tenantId },
    data: {
      stock: Math.max(0, (all._sum.onHand || 0) - (all._sum.reserved || 0)),
      lastMovementAt: new Date(),
    },
  })
}

export async function postMovement(input: MoveInput, externalTx?: Tx) {
  const run = async (tx: Tx) => {
    const setting = await tx.stockSetting.findUnique({ where: { tenantId: input.tenantId } })
    if (setting?.countingFrozen && !['COUNT_PLUS', 'COUNT_MINUS'].includes(input.kind)) {
      throw new Error('Sayım sırasında stok hareketi donduruldu')
    }
    const qty = Math.round(Number(input.quantity))
    if (!qty || qty === 0) throw new Error('Miktar gerekli')
    const abs = Math.abs(qty)
    const warehouse = await tx.warehouse.findFirst({
      where: { id: input.warehouseId, tenantId: input.tenantId },
    })
    if (!warehouse) throw new Error('Depo bulunamadı')
    const product = await tx.product.findFirst({ where: { id: input.productId, tenantId: input.tenantId } })
    if (!product) throw new Error('Ürün bulunamadı')

    const vKey = variantKey(input.variantId)
    const balance = await lockBalance(tx, input.tenantId, input.warehouseId, input.productId, vKey)
    const allowNeg = setting?.allowNegative || warehouse.allowNegative
    const unitCostIn = (Number(input.unitCost) || 0) * (Number(input.fxRate) || 1) + (Number(input.extraCost) || 0) / abs

    let onHandDelta = 0
    let reservedDelta = 0
    let inboundDelta = 0
    let newAvg = balance.avgCost
    let usedCost = unitCostIn

    switch (input.kind) {
      case 'PURCHASE':
      case 'PRODUCTION_IN':
      case 'CUSTOMER_RETURN':
      case 'COUNT_PLUS':
      case 'OPENING':
        onHandDelta = abs
        if (setting?.costingMethod === 'AVERAGE' || !setting) {
          const total = balance.onHand * balance.avgCost + abs * unitCostIn
          newAvg = balance.onHand + abs > 0 ? total / (balance.onHand + abs) : unitCostIn
        } else {
          newAvg = unitCostIn
        }
        if (input.lotCode || product.lotTracked || product.expiryTracked) {
          await tx.stockLot.create({
            data: {
              tenantId: input.tenantId,
              warehouseId: input.warehouseId,
              productId: input.productId,
              variantId: input.variantId || null,
              lotCode: input.lotCode || `LOT-${Date.now()}`,
              expiryDate: input.expiryDate || null,
              qty: abs,
              unitCost: unitCostIn,
            },
          })
        }
        if (input.serial || product.serialTracked) {
          if (!input.serial) throw new Error('Seri numarası gerekli')
          await tx.stockSerial.create({
            data: {
              tenantId: input.tenantId,
              warehouseId: input.warehouseId,
              productId: input.productId,
              serial: input.serial,
              status: 'IN_STOCK',
            },
          })
        }
        break
      case 'SALE':
      case 'SUPPLIER_RETURN':
      case 'WASTE':
      case 'COUNT_MINUS':
      case 'CONSUMPTION':
      case 'SHIP':
        onHandDelta = -abs
        if (input.kind === 'SHIP') reservedDelta = -abs
        if (!allowNeg && available(balance) < abs && input.kind !== 'SHIP') {
          throw new Error(`${product.name} kullanılabilir stok yetersiz`)
        }
        if (input.kind === 'SHIP' && !allowNeg && balance.onHand < abs) {
          throw new Error(`${product.name} stok yetersiz`)
        }
        usedCost =
          setting?.costingMethod === 'FIFO' || setting?.costingMethod === 'LIFO'
            ? await applyFifo(tx, input, abs, setting.costingMethod)
            : balance.avgCost
        if (input.serial) {
          await tx.stockSerial.updateMany({
            where: { tenantId: input.tenantId, serial: input.serial },
            data: { status: 'SOLD', warehouseId: null, orderId: input.orderId || null },
          })
        }
        break
      case 'RESERVE':
        reservedDelta = abs
        if (!allowNeg && available(balance) < abs) throw new Error(`${product.name} kullanılabilir stok yetersiz`)
        break
      case 'RELEASE':
        reservedDelta = -Math.min(abs, balance.reserved)
        break
      case 'TRANSFER_OUT':
        onHandDelta = -abs
        inboundDelta = 0
        if (!allowNeg && available(balance) < abs) throw new Error(`${product.name} transfer için stok yetersiz`)
        if (input.toWarehouseId) {
          const dest = await lockBalance(tx, input.tenantId, input.toWarehouseId, input.productId, vKey)
          await tx.stockBalance.update({
            where: { id: dest.id },
            data: { inbound: { increment: abs } },
          })
        }
        usedCost = balance.avgCost
        break
      case 'TRANSFER_IN':
        onHandDelta = abs
        inboundDelta = -abs
        newAvg =
          balance.onHand + abs > 0
            ? (balance.onHand * balance.avgCost + abs * (input.unitCost || balance.avgCost)) / (balance.onHand + abs)
            : balance.avgCost
        break
      default:
        throw new Error('Bilinmeyen hareket tipi')
    }

    const nextOnHand = balance.onHand + onHandDelta
    const nextReserved = Math.max(0, balance.reserved + reservedDelta)
    const nextInbound = Math.max(0, balance.inbound + inboundDelta)
    if (!allowNeg && nextOnHand < 0) throw new Error(`${product.name} negatif stoka düşemez`)

    await tx.stockBalance.update({
      where: { id: balance.id },
      data: {
        onHand: nextOnHand,
        reserved: nextReserved,
        inbound: nextInbound,
        avgCost: newAvg,
      },
    })

    const movement = await tx.stockMovement.create({
      data: {
        tenantId: input.tenantId,
        productId: input.productId,
        variantId: input.variantId || null,
        warehouseId: input.warehouseId,
        toWarehouseId: input.toWarehouseId || null,
        quantity: onHandDelta !== 0 ? onHandDelta : reservedDelta !== 0 ? reservedDelta : abs,
        kind: input.kind,
        note: input.note || null,
        orderId: input.orderId || null,
        documentNo: input.documentNo || null,
        userId: input.userId || null,
        unitCost: usedCost,
        extraCost: input.extraCost || 0,
        fxRate: input.fxRate || 1,
        reversedOfId: input.reversedOfId || null,
        status: input.kind === 'TRANSFER_OUT' ? 'IN_TRANSIT' : 'POSTED',
        unit: product.unit,
      },
    })

    const bundles = await tx.bundleItem.findMany({ where: { productId: input.productId } })
    if (bundles.length && (input.kind === 'SALE' || input.kind === 'SHIP' || input.kind === 'RESERVE')) {
      for (const bundle of bundles) {
        await postMovement(
          {
            ...input,
            productId: bundle.componentId,
            quantity: abs * bundle.quantity,
            note: `Set bileşeni (${product.name})`,
            skipAlerts: true,
          },
          tx
        )
      }
    }

    await syncProductStock(tx, input.tenantId, input.productId, input.variantId)
    return movement
  }

  const movement = externalTx ? await run(externalTx) : await prisma.$transaction((tx) => run(tx))
  if (!input.skipAlerts && !externalTx) {
    await raiseAlerts(input.tenantId, input.productId, input.warehouseId)
  }
  return movement
}

export async function reverseMovement(tenantId: string, movementId: string, userId?: string) {
  const original = await prisma.stockMovement.findFirst({
    where: { id: movementId, tenantId },
  })
  if (!original) throw new Error('Hareket bulunamadı')
  if (original.reversedOfId) throw new Error('Bu kayıt zaten ters kayıt')
  const existing = await prisma.stockMovement.findFirst({ where: { reversedOfId: original.id } })
  if (existing) throw new Error('Zaten iptal edilmiş')
  const opposite: Record<string, MoveKind> = {
    PURCHASE: 'SUPPLIER_RETURN',
    PRODUCTION_IN: 'CONSUMPTION',
    CUSTOMER_RETURN: 'WASTE',
    COUNT_PLUS: 'COUNT_MINUS',
    OPENING: 'COUNT_MINUS',
    SALE: 'CUSTOMER_RETURN',
    SUPPLIER_RETURN: 'PURCHASE',
    WASTE: 'COUNT_PLUS',
    COUNT_MINUS: 'COUNT_PLUS',
    CONSUMPTION: 'PRODUCTION_IN',
    TRANSFER_OUT: 'TRANSFER_IN',
    TRANSFER_IN: 'TRANSFER_OUT',
    RESERVE: 'RELEASE',
    RELEASE: 'RESERVE',
    SHIP: 'CUSTOMER_RETURN',
  }
  const kind = opposite[original.kind]
  if (!kind || !original.warehouseId) throw new Error('Bu hareket terslenemez')
  return postMovement({
    tenantId,
    productId: original.productId,
    variantId: original.variantId,
    warehouseId: original.kind === 'TRANSFER_IN' && original.toWarehouseId ? original.toWarehouseId : original.warehouseId,
    toWarehouseId: original.toWarehouseId,
    quantity: Math.abs(original.quantity),
    kind,
    note: `Ters kayıt: ${original.documentNo || original.id}`,
    documentNo: `REV-${original.documentNo || original.id.slice(-6)}`,
    userId,
    unitCost: original.unitCost,
    reversedOfId: original.id,
  })
}

export async function reserveStock(
  tx: Prisma.TransactionClient | PrismaClient,
  tenantId: string,
  orderId: string,
  items: Array<{ productId: string; variantId?: string | null; quantity: number; name: string }>
) {
  const warehouse = await defaultWarehouse(tenantId)
  if (!warehouse) throw new Error('Depo tanımlı değil')
  for (const item of items) {
    await postMovement(
      {
        tenantId,
        productId: item.productId,
        variantId: item.variantId,
        warehouseId: warehouse.id,
        quantity: item.quantity,
        kind: 'RESERVE',
        orderId,
        note: `Sipariş rezervasyonu ${item.name}`,
        documentNo: orderId,
        skipAlerts: true,
      },
      tx
    )
  }
}

export async function releaseStock(
  tx: Prisma.TransactionClient | PrismaClient,
  tenantId: string,
  orderId: string,
  items: Array<{ productId: string; variantId?: string | null; quantity: number }>
) {
  const warehouse = await defaultWarehouse(tenantId)
  if (!warehouse) return
  for (const item of items) {
    await postMovement(
      {
        tenantId,
        productId: item.productId,
        variantId: item.variantId,
        warehouseId: warehouse.id,
        quantity: item.quantity,
        kind: 'RELEASE',
        orderId,
        note: 'Sipariş iptal / iade',
        skipAlerts: true,
      },
      tx
    )
  }
}

export async function shipReserved(
  tx: Prisma.TransactionClient | PrismaClient,
  tenantId: string,
  orderId: string,
  items: Array<{ productId: string; variantId?: string | null; quantity: number }>
) {
  const warehouse = await defaultWarehouse(tenantId)
  if (!warehouse) return
  for (const item of items) {
    await postMovement(
      {
        tenantId,
        productId: item.productId,
        variantId: item.variantId,
        warehouseId: warehouse.id,
        quantity: item.quantity,
        kind: 'SHIP',
        orderId,
        note: 'Sevkiyat / stok düşümü',
        skipAlerts: true,
      },
      tx
    )
  }
}

export function toBaseQty(
  qty: number,
  fromUnit: string,
  product: { unit: string; unitFactor: number; unitConversions: string; purchaseUnit?: string }
) {
  if (fromUnit === product.unit) return qty
  try {
    const conv = JSON.parse(product.unitConversions || '[]') as Array<{ from: string; to: string; factor: number }>
    const row = conv.find((c) => c.from === fromUnit && c.to === product.unit)
    if (row) return qty * row.factor
  } catch {
    /* ignore */
  }
  if (fromUnit === product.purchaseUnit) return qty * (product.unitFactor || 1)
  return qty
}

export function nextDoc(prefix: string) {
  return `${prefix}-${Date.now().toString(36).toUpperCase()}`
}
