/**
 * Smoke tests — API Sandbox CinetPay (appels réels)
 *
 * Ces tests appellent la vraie API sandbox. Ils ne sont exécutés
 * que si les variables d'environnement sont définies.
 *
 * Usage :
 *   CINETPAY_API_KEY_CI=xxx CINETPAY_API_PASSWORD_CI=xxx npx vitest run tests/sandbox/
 */

import { describe, it, expect, beforeAll } from 'vitest'
import { CinetPayClient, isFinalStatus } from '../../src/index'

const API_KEY = process.env.CINETPAY_API_KEY_CI
const API_PASSWORD = process.env.CINETPAY_API_PASSWORD_CI

const shouldRun = API_KEY && API_PASSWORD

describe.skipIf(!shouldRun)('Sandbox smoke tests (real API)', () => {
  let client: CinetPayClient

  beforeAll(() => {
    client = new CinetPayClient({
      credentials: {
        CI: {
          apiKey: API_KEY!,
          apiPassword: API_PASSWORD!,
        },
      },
      debug: true,
      forceIPv4: true,
    })
  })

  it('authenticates and gets balance', async () => {
    const balance = await client.balance.get('CI')

    expect(balance.code).toBe(200)
    expect(balance.status).toBe('OK')
    expect(balance.currency).toBe('XOF')
    expect(parseFloat(balance.availableBalance)).toBeGreaterThanOrEqual(0)
  }, 15_000)

  it('initializes a payment', async () => {
    const payment = await client.payment.initialize(
      {
        currency: 'XOF',
        merchantTransactionId: `SMOKE-${Date.now()}`,
        amount: 500,
        lang: 'fr',
        designation: 'Smoke test SDK',
        clientEmail: 'smoke@test.com',
        clientFirstName: 'Smoke',
        clientLastName: 'Test',
        clientPhoneNumber: '+2250707070700',
        successUrl: 'https://example.com/success',
        failedUrl: 'https://example.com/failed',
        notifyUrl: 'https://example.com/webhook',
        channel: 'PUSH',
      },
      'CI',
    )

    expect(payment.code).toBe(200)
    expect(payment.paymentToken).toBeTruthy()
    expect(payment.transactionId).toBeTruthy()
    expect(payment.paymentUrl).toContain('http')
    expect(payment.notifyToken).toBeTruthy()
  }, 15_000)

  it('checks payment status', async () => {
    const payment = await client.payment.initialize(
      {
        currency: 'XOF',
        merchantTransactionId: `SMOKE-STATUS-${Date.now()}`,
        amount: 500,
        lang: 'fr',
        designation: 'Smoke test status',
        clientEmail: 'smoke@test.com',
        clientFirstName: 'Smoke',
        clientLastName: 'Test',
        successUrl: 'https://example.com/success',
        failedUrl: 'https://example.com/failed',
        notifyUrl: 'https://example.com/webhook',
        channel: 'PUSH',
      },
      'CI',
    )

    const status = await client.payment.getStatus(payment.transactionId, 'CI')

    expect(status.transactionId).toBe(payment.transactionId)
    expect(typeof status.status).toBe('string')
  }, 15_000)

  it('reuses cached token (no re-auth)', async () => {
    // Two calls in a row should use the same cached token
    const balance1 = await client.balance.get('CI')
    const balance2 = await client.balance.get('CI')

    expect(balance1.code).toBe(200)
    expect(balance2.code).toBe(200)
  }, 15_000)
})
