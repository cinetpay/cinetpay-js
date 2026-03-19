import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { CinetPayClient } from '../../src/client'
import { createMockFetch } from '../helpers/mock-fetch'
import {
  AUTH_SUCCESS,
  PAYMENT_INIT_SUCCESS,
  TRANSFER_PENDING,
  EXPIRED_TOKEN_RESPONSE,
} from '../helpers/fixtures'

describe('Security', () => {
  let originalFetch: typeof globalThis.fetch

  beforeEach(() => {
    originalFetch = globalThis.fetch
    globalThis.fetch = createMockFetch([]) as typeof fetch
  })

  afterEach(() => {
    globalThis.fetch = originalFetch
  })

  it('rejects non-HTTPS baseUrl', () => {
    expect(
      () =>
        new CinetPayClient({
          credentials: { CI: { apiKey: 'k', apiPassword: 'p' } },
          baseUrl: 'http://api.cinetpay.net',
        }),
    ).toThrow('HTTPS')
  })

  it('allows localhost for development', () => {
    expect(
      () =>
        new CinetPayClient({
          credentials: { CI: { apiKey: 'k', apiPassword: 'p' } },
          baseUrl: 'http://localhost:3000',
        }),
    ).not.toThrow()
  })

  it('allows 127.0.0.1 for development', () => {
    expect(
      () =>
        new CinetPayClient({
          credentials: { CI: { apiKey: 'k', apiPassword: 'p' } },
          baseUrl: 'http://127.0.0.1:8080',
        }),
    ).not.toThrow()
  })

  it('rejects invalid URL as baseUrl', () => {
    expect(
      () =>
        new CinetPayClient({
          credentials: { CI: { apiKey: 'k', apiPassword: 'p' } },
          baseUrl: 'https://not a url',
        }),
    ).toThrow('not a valid URL')
  })

  it('warns on unknown domain (SSRF protection)', () => {
    const warn = vi.fn()
    new CinetPayClient({
      credentials: { CI: { apiKey: 'k', apiPassword: 'p' } },
      baseUrl: 'https://evil.com',
      logger: { debug: vi.fn(), warn, error: vi.fn() },
    })
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('not a known CinetPay domain'),
    )
  })

  it('does not warn on api.cinetpay.net', () => {
    const warn = vi.fn()
    new CinetPayClient({
      credentials: { CI: { apiKey: 'k', apiPassword: 'p' } },
      baseUrl: 'https://api.cinetpay.net',
      logger: { debug: vi.fn(), warn, error: vi.fn() },
    })
    expect(warn).not.toHaveBeenCalledWith(
      expect.stringContaining('not a known CinetPay domain'),
    )
  })

  it('does not warn on api.cinetpay.co', () => {
    const warn = vi.fn()
    new CinetPayClient({
      credentials: { CI: { apiKey: 'k', apiPassword: 'p' } },
      baseUrl: 'https://api.cinetpay.co',
      logger: { debug: vi.fn(), warn, error: vi.fn() },
    })
    expect(warn).not.toHaveBeenCalledWith(
      expect.stringContaining('not a known CinetPay domain'),
    )
  })

  it('toJSON does not leak credentials', () => {
    const client = new CinetPayClient({
      credentials: { CI: { apiKey: 'secret-key', apiPassword: 'secret-pass' } },
      baseUrl: 'https://api.cinetpay.net',
    })
    const json = JSON.stringify(client)
    expect(json).not.toContain('secret-key')
    expect(json).not.toContain('secret-pass')
    expect(JSON.parse(json)).toEqual({ countries: ['CI'] })
  })

  it('revokeToken clears cache for a country', async () => {
    let authCallCount = 0
    globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url
      const method = init?.method ?? 'GET'

      if (method === 'POST' && url.includes('/v1/oauth/login')) {
        authCallCount++
        return new Response(JSON.stringify(AUTH_SUCCESS), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      }

      if (url.includes('/v1/balances')) {
        return new Response(
          JSON.stringify({ code: 200, status: 'OK', available_balance: '100', currency: 'XOF' }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        )
      }

      return new Response(JSON.stringify({ code: 404 }), { status: 404 })
    }) as typeof fetch

    const client = new CinetPayClient({
      credentials: { CI: { apiKey: 'k', apiPassword: 'p' } },
      baseUrl: 'https://api.cinetpay.net',
    })

    await client.balance.get('CI') // auth call 1
    await client.balance.get('CI') // cache hit, no auth
    expect(authCallCount).toBe(1)

    await client.revokeToken('CI')

    await client.balance.get('CI') // cache miss, auth call 2
    expect(authCallCount).toBe(2)
  })

  it('revokeToken throws on unknown country', async () => {
    const client = new CinetPayClient({
      credentials: { CI: { apiKey: 'k', apiPassword: 'p' } },
      baseUrl: 'https://api.cinetpay.net',
    })
    await expect(client.revokeToken('NG')).rejects.toThrow('No credentials configured')
  })

  it('revokeAllTokens clears all countries', async () => {
    let authCallCount = 0
    globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url
      const method = init?.method ?? 'GET'

      if (method === 'POST' && url.includes('/v1/oauth/login')) {
        authCallCount++
        return new Response(JSON.stringify(AUTH_SUCCESS), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      }

      return new Response(
        JSON.stringify({ code: 200, status: 'OK', available_balance: '100', currency: 'XOF' }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      )
    }) as typeof fetch

    const client = new CinetPayClient({
      credentials: {
        CI: { apiKey: 'k1', apiPassword: 'p1' },
        SN: { apiKey: 'k2', apiPassword: 'p2' },
      },
      baseUrl: 'https://api.cinetpay.net',
    })

    await client.balance.get('CI')
    await client.balance.get('SN')
    expect(authCallCount).toBe(2)

    await client.revokeAllTokens()

    await client.balance.get('CI')
    await client.balance.get('SN')
    expect(authCallCount).toBe(4) // 2 new auth calls
  })
})

describe('Token retry on payment and transfer', () => {
  let originalFetch: typeof globalThis.fetch

  beforeEach(() => {
    originalFetch = globalThis.fetch
  })

  afterEach(() => {
    globalThis.fetch = originalFetch
  })

  it('payment.initialize retries on expired token', async () => {
    let paymentCallCount = 0

    globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url
      const method = init?.method ?? 'GET'

      if (method === 'POST' && url.includes('/v1/oauth/login')) {
        return new Response(JSON.stringify(AUTH_SUCCESS), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      }

      if (method === 'POST' && url.includes('/v1/payment')) {
        paymentCallCount++
        if (paymentCallCount === 1) {
          return new Response(JSON.stringify(EXPIRED_TOKEN_RESPONSE), {
            status: 401,
            headers: { 'Content-Type': 'application/json' },
          })
        }
        return new Response(JSON.stringify(PAYMENT_INIT_SUCCESS), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      }

      return new Response(JSON.stringify({ code: 404 }), { status: 404 })
    }) as typeof fetch

    const client = new CinetPayClient({
      credentials: { CI: { apiKey: 'k', apiPassword: 'p' } },
      baseUrl: 'https://api.cinetpay.net',
    })

    const result = await client.payment.initialize(
      {
        currency: 'XOF',
        merchantTransactionId: 'TEST-001',
        amount: 500,
        lang: 'fr',
        designation: 'Test',
        clientEmail: 'test@test.com',
        clientFirstName: 'John',
        clientLastName: 'Doe',
        successUrl: 'https://example.com/ok',
        failedUrl: 'https://example.com/ko',
        notifyUrl: 'https://example.com/notify',
        channel: 'PUSH',
      },
      'CI',
    )

    expect(paymentCallCount).toBe(2)
    expect(result.paymentToken).toBeDefined()
  })

  it('transfer.create retries on expired token', async () => {
    let transferCallCount = 0

    globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url
      const method = init?.method ?? 'GET'

      if (method === 'POST' && url.includes('/v1/oauth/login')) {
        return new Response(JSON.stringify(AUTH_SUCCESS), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      }

      if (method === 'POST' && url.includes('/v1/transfer')) {
        transferCallCount++
        if (transferCallCount === 1) {
          return new Response(JSON.stringify(EXPIRED_TOKEN_RESPONSE), {
            status: 401,
            headers: { 'Content-Type': 'application/json' },
          })
        }
        return new Response(JSON.stringify(TRANSFER_PENDING), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      }

      return new Response(JSON.stringify({ code: 404 }), { status: 404 })
    }) as typeof fetch

    const client = new CinetPayClient({
      credentials: { CI: { apiKey: 'k', apiPassword: 'p' } },
      baseUrl: 'https://api.cinetpay.net',
    })

    const result = await client.transfer.create(
      {
        currency: 'XOF',
        merchantTransactionId: 'TR-001',
        phoneNumber: '+2250707000001',
        amount: 500,
        paymentMethod: 'OM_CI',
        reason: 'Test',
        notifyUrl: 'https://example.com/notify',
      },
      'CI',
    )

    expect(transferCallCount).toBe(2)
    expect(result.transactionId).toBeDefined()
  })

  it('payment.getStatus retries on expired token', async () => {
    let statusCallCount = 0

    globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url
      const method = init?.method ?? 'GET'

      if (method === 'POST' && url.includes('/v1/oauth/login')) {
        return new Response(JSON.stringify(AUTH_SUCCESS), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      }

      if (method === 'GET' && url.includes('/v1/payment/')) {
        statusCallCount++
        if (statusCallCount === 1) {
          return new Response(JSON.stringify(EXPIRED_TOKEN_RESPONSE), {
            status: 401,
            headers: { 'Content-Type': 'application/json' },
          })
        }
        return new Response(
          JSON.stringify({
            code: 100,
            status: 'SUCCESS',
            merchant_transaction_id: 'X',
            transaction_id: 'Y',
            user: { name: 'A', email: 'a@b.com', phone_number: '+225' },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        )
      }

      return new Response(JSON.stringify({ code: 404 }), { status: 404 })
    }) as typeof fetch

    const client = new CinetPayClient({
      credentials: { CI: { apiKey: 'k', apiPassword: 'p' } },
      baseUrl: 'https://api.cinetpay.net',
    })

    const status = await client.payment.getStatus('token-abc', 'CI')
    expect(statusCallCount).toBe(2)
    expect(status.status).toBe('SUCCESS')
  })

  it('transfer.getStatus retries on expired token', async () => {
    let statusCallCount = 0

    globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url
      const method = init?.method ?? 'GET'

      if (method === 'POST' && url.includes('/v1/oauth/login')) {
        return new Response(JSON.stringify(AUTH_SUCCESS), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      }

      if (method === 'GET' && url.includes('/v1/transfer/')) {
        statusCallCount++
        if (statusCallCount === 1) {
          return new Response(JSON.stringify(EXPIRED_TOKEN_RESPONSE), {
            status: 401,
            headers: { 'Content-Type': 'application/json' },
          })
        }
        return new Response(
          JSON.stringify({
            code: 100,
            status: 'SUCCESS',
            merchant_transaction_id: 'X',
            transaction_id: 'Y',
            amount: '500',
            fee_amount: '2',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        )
      }

      return new Response(JSON.stringify({ code: 404 }), { status: 404 })
    }) as typeof fetch

    const client = new CinetPayClient({
      credentials: { CI: { apiKey: 'k', apiPassword: 'p' } },
      baseUrl: 'https://api.cinetpay.net',
    })

    const status = await client.transfer.getStatus('tx-abc', 'CI')
    expect(statusCallCount).toBe(2)
    expect(status.status).toBe('SUCCESS')
  })
})
