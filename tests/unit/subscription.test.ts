import { describe, expect, it, vi } from 'vitest'

vi.mock('@/lib/db', () => ({ default: {} }))

import { ALL_PRODUCTS, GRACE_DAYS, TRIAL_DAYS, planProducts, subscriptionOf, trialEndsFrom } from '../../src/lib/subscription'

const now = new Date('2026-12-01T12:00:00Z')
const days = (n: number) => new Date(now.getTime() + n * 86_400_000)

describe('subscriptionOf', () => {
  it('starts a 15 day trial', () => {
    expect(TRIAL_DAYS).toBe(15)
    const sub = subscriptionOf({ status: 'ACTIVE', trialEndsAt: trialEndsFrom(now), nextPaymentDue: null }, now)
    expect(sub.state).toBe('trial')
    expect(sub.daysLeft).toBe(15)
    expect(sub.usable).toBe(true)
  })

  it('locks when the trial is over and nothing was paid', () => {
    const sub = subscriptionOf({ status: 'ACTIVE', trialEndsAt: days(-1), nextPaymentDue: null }, now)
    expect(sub.state).toBe('expired')
    expect(sub.usable).toBe(false)
    expect(sub.label).toBe('Deneme bitti')
  })

  it('is active while the paid period runs, even if a trial date is left over', () => {
    const sub = subscriptionOf({ status: 'ACTIVE', trialEndsAt: days(-20), nextPaymentDue: days(10) }, now)
    expect(sub.state).toBe('active')
    expect(sub.usable).toBe(true)
  })

  it('gives a grace period after a missed paid due date, then locks', () => {
    const grace = subscriptionOf({ status: 'ACTIVE', trialEndsAt: null, nextPaymentDue: days(-1) }, now)
    expect(grace.state).toBe('grace')
    expect(grace.usable).toBe(true)
    const late = subscriptionOf({ status: 'ACTIVE', trialEndsAt: null, nextPaymentDue: days(-GRACE_DAYS - 1) }, now)
    expect(late.state).toBe('expired')
    expect(late.usable).toBe(false)
  })

  it('locks suspended tenants even with a paid period', () => {
    const sub = subscriptionOf({ status: 'SUSPENDED', trialEndsAt: null, nextPaymentDue: days(30) }, now)
    expect(sub.state).toBe('suspended')
    expect(sub.usable).toBe(false)
  })

  it('leaves legacy tenants without any dates open', () => {
    const sub = subscriptionOf({ status: 'ACTIVE', trialEndsAt: null, nextPaymentDue: null }, now)
    expect(sub.state).toBe('none')
    expect(sub.usable).toBe(true)
  })
})

describe('planProducts', () => {
  it('opens every product when the plan lists none', () => {
    expect(planProducts({ products: [] })).toEqual(ALL_PRODUCTS)
    expect(planProducts(null)).toEqual(ALL_PRODUCTS)
  })

  it('keeps only known products when a plan is restricted', () => {
    expect(planProducts({ products: ['adisyon', 'qrmenu', 'bogus'] })).toEqual(['adisyon', 'qrmenu'])
  })
})
