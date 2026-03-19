import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { CinetPayClient } from '../../src/client'
import { createMockFetch } from '../helpers/mock-fetch'
import {
  AUTH_SUCCESS,
  PAYMENT_INIT_SUCCESS,
  PAYMENT_STATUS_SUCCESS,
  TRANSFER_PENDING,
  TRANSFER_STATUS_SUCCESS,
  BALANCE_SUCCESS,
  EXPIRED_TOKEN_RESPONSE,
} from '../helpers/fixtures'

const BASE_CONFIG = {
  credentials: {
    CI: { apiKey: 'test-key-ci', apiPassword: 'test-pass-ci' },
    SN: { apiKey: 'test-key-sn', apiPassword: 'test-pass-sn' },
  },
  baseUrl: 'https://api.test.cinetpay.net',
}

describe('CinetPayClient', () => {
  let originalFetch: typeof globalThis.fetch

  beforeEach(() => {
    originalFetch = globalThis.fetch
  })

  afterEach(() => {
    globalThis.fetch = originalFetch
  })

  it('throws if no credentials provided', () => {
    expect(() => new CinetPayClient({ credentials: {} })).toThrow(
      'At least one country credential',
    )
  })

  it('returns configured countries', () => {
    globalThis.fetch = createMockFetch([]) as typeof fetch
    const client = new CinetPayClient(BASE_CONFIG)
    expect(client.countries()).toEqual(['CI', 'SN'])
  })

  it('initializes a payment', async () => {
    globalThis.fetch = createMockFetch([
      { method: 'POST', path: '/v1/oauth/login', response: { body: AUTH_SUCCESS } },
      { method: 'POST', path: '/v1/payment', response: { body: PAYMENT_INIT_SUCCESS } },
    ]) as typeof fetch

    const client = new CinetPayClient(BASE_CONFIG)
    const result = await client.payment.initialize(
      {
        currency: 'XOF',
        merchantTransactionId: 'MY-ORDER-001',
        amount: 1000,
        lang: 'fr',
        designation: 'Test payment',
        clientEmail: 'john@test.com',
        clientFirstName: 'John',
        clientLastName: 'Doe',
        successUrl: 'https://example.com/success',
        failedUrl: 'https://example.com/failed',
        notifyUrl: 'https://example.com/notify',
        channel: 'PUSH',
      },
      'CI',
    )

    expect(result.paymentToken).toBe(PAYMENT_INIT_SUCCESS.payment_token)
    expect(result.paymentUrl).toBe(PAYMENT_INIT_SUCCESS.payment_url)
    expect(result.details.mustBeRedirected).toBe(true)
  })

  it('gets payment status', async () => {
    globalThis.fetch = createMockFetch([
      { method: 'POST', path: '/v1/oauth/login', response: { body: AUTH_SUCCESS } },
      { method: 'GET', path: '/v1/payment/', response: { body: PAYMENT_STATUS_SUCCESS } },
    ]) as typeof fetch

    const client = new CinetPayClient(BASE_CONFIG)
    const status = await client.payment.getStatus('token-abc', 'CI')

    expect(status.status).toBe('SUCCESS')
    expect(status.user.name).toBe('Doe John')
  })

  it('creates a transfer', async () => {
    globalThis.fetch = createMockFetch([
      { method: 'POST', path: '/v1/oauth/login', response: { body: AUTH_SUCCESS } },
      { method: 'POST', path: '/v1/transfer', response: { body: TRANSFER_PENDING } },
    ]) as typeof fetch

    const client = new CinetPayClient(BASE_CONFIG)
    const result = await client.transfer.create(
      {
        currency: 'XOF',
        merchantTransactionId: 'TRANSFER-001',
        phoneNumber: '+2250707000001',
        amount: 200,
        paymentMethod: 'OM_CI',
        reason: 'Test transfer',
        notifyUrl: 'https://example.com/notify',
      },
      'CI',
    )

    expect(result.status).toBe('PENDING')
    expect(result.transactionId).toBe(TRANSFER_PENDING.transaction_id)
  })

  it('gets transfer status', async () => {
    globalThis.fetch = createMockFetch([
      { method: 'POST', path: '/v1/oauth/login', response: { body: AUTH_SUCCESS } },
      { method: 'GET', path: '/v1/transfer/', response: { body: TRANSFER_STATUS_SUCCESS } },
    ]) as typeof fetch

    const client = new CinetPayClient(BASE_CONFIG)
    const status = await client.transfer.getStatus('tx-123', 'CI')
    expect(status.status).toBe('SUCCESS')
    expect(status.feeAmount).toBe('2')
  })

  it('gets balance', async () => {
    globalThis.fetch = createMockFetch([
      { method: 'POST', path: '/v1/oauth/login', response: { body: AUTH_SUCCESS } },
      { method: 'GET', path: '/v1/balances', response: { body: BALANCE_SUCCESS } },
    ]) as typeof fetch

    const client = new CinetPayClient(BASE_CONFIG)
    const balance = await client.balance.get('CI')

    expect(balance.availableBalance).toBe('249711.74')
    expect(balance.currency).toBe('XOF')
  })

  it('throws on unknown country', async () => {
    globalThis.fetch = createMockFetch([]) as typeof fetch
    const client = new CinetPayClient(BASE_CONFIG)

    await expect(client.balance.get('NG')).rejects.toThrow(
      'No credentials configured for country "NG"',
    )
  })

  it('retries on expired token', async () => {
    let paymentCallCount = 0
    const freshToken = 'fresh-jwt-token'

    globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url
      const method = init?.method ?? 'GET'

      if (method === 'POST' && url.includes('/v1/oauth/login')) {
        return new Response(
          JSON.stringify({
            ...AUTH_SUCCESS,
            access_token: paymentCallCount === 0 ? 'expired-token' : freshToken,
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        )
      }

      if (method === 'GET' && url.includes('/v1/balances')) {
        paymentCallCount++
        if (paymentCallCount === 1) {
          return new Response(JSON.stringify(EXPIRED_TOKEN_RESPONSE), {
            status: 401,
            headers: { 'Content-Type': 'application/json' },
          })
        }
        return new Response(JSON.stringify(BALANCE_SUCCESS), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      }

      return new Response(JSON.stringify({ code: 404 }), { status: 404 })
    }) as typeof fetch

    const client = new CinetPayClient(BASE_CONFIG)
    const balance = await client.balance.get('CI')

    expect(balance.availableBalance).toBe('249711.74')
    expect(paymentCallCount).toBe(2) // first call failed, second succeeded
  })

  it('uses separate tokens per country', async () => {
    const tokens: string[] = []

    globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url
      const method = init?.method ?? 'GET'
      const body = init?.body ? JSON.parse(init.body as string) : null

      if (method === 'POST' && url.includes('/v1/oauth/login')) {
        const token = `token-${body.api_key}`
        return new Response(
          JSON.stringify({ ...AUTH_SUCCESS, access_token: token }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        )
      }

      if (method === 'GET' && url.includes('/v1/balances')) {
        const authHeader = (init?.headers as Record<string, string>)?.Authorization ?? ''
        tokens.push(authHeader)
        return new Response(JSON.stringify(BALANCE_SUCCESS), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      }

      return new Response(JSON.stringify({ code: 404 }), { status: 404 })
    }) as typeof fetch

    const client = new CinetPayClient(BASE_CONFIG)
    await client.balance.get('CI')
    await client.balance.get('SN')

    expect(tokens[0]).toBe('Bearer token-test-key-ci')
    expect(tokens[1]).toBe('Bearer token-test-key-sn')
  })

  it('coalesces concurrent auth calls (no token stampede)', async () => {
    let authCallCount = 0

    globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url
      const method = init?.method ?? 'GET'

      if (method === 'POST' && url.includes('/v1/oauth/login')) {
        authCallCount++
        // Simulate slow auth
        await new Promise((r) => setTimeout(r, 50))
        return new Response(JSON.stringify(AUTH_SUCCESS), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      }

      if (method === 'GET' && url.includes('/v1/balances')) {
        return new Response(JSON.stringify(BALANCE_SUCCESS), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      }

      return new Response(JSON.stringify({ code: 404 }), { status: 404 })
    }) as typeof fetch

    const client = new CinetPayClient(BASE_CONFIG)

    // Fire 5 concurrent balance requests — should trigger only 1 auth call
    await Promise.all([
      client.balance.get('CI'),
      client.balance.get('CI'),
      client.balance.get('CI'),
      client.balance.get('CI'),
      client.balance.get('CI'),
    ])

    expect(authCallCount).toBe(1) // Only 1 auth, not 5
  })
})
