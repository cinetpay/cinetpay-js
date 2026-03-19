import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { CinetPayClient } from '../../src/client'
import { ConsoleLogger, NoopLogger } from '../../src/logger'
import type { Logger } from '../../src/logger'
import { createMockFetch } from '../helpers/mock-fetch'
import { AUTH_SUCCESS, BALANCE_SUCCESS } from '../helpers/fixtures'

const BASE_URL = 'https://api.test.cinetpay.net'

describe('NoopLogger', () => {
  it('produces no output', () => {
    const logger = new NoopLogger()
    // Should not throw
    logger.debug('test')
    logger.warn('test')
    logger.error('test')
  })
})

describe('ConsoleLogger', () => {
  it('writes to console with [cinetpay] prefix', () => {
    const spy = vi.spyOn(console, 'debug').mockImplementation(() => {})
    const logger = new ConsoleLogger()
    logger.debug('hello', { key: 'value' })
    expect(spy).toHaveBeenCalledWith('[cinetpay] hello', { key: 'value' })
    spy.mockRestore()
  })
})

describe('Logger integration', () => {
  let originalFetch: typeof globalThis.fetch

  beforeEach(() => {
    originalFetch = globalThis.fetch
    globalThis.fetch = createMockFetch([
      { method: 'POST', path: '/v1/oauth/login', response: { body: AUTH_SUCCESS } },
      { method: 'GET', path: '/v1/balances', response: { body: BALANCE_SUCCESS } },
    ]) as typeof fetch
  })

  afterEach(() => {
    globalThis.fetch = originalFetch
  })

  it('logs nothing by default', async () => {
    const spy = vi.spyOn(console, 'debug').mockImplementation(() => {})
    const client = new CinetPayClient({
      credentials: { CI: { apiKey: 'k', apiPassword: 'p' } },
      baseUrl: BASE_URL,
    })
    await client.balance.get('CI')
    expect(spy).not.toHaveBeenCalled()
    spy.mockRestore()
  })

  it('logs when debug: true', async () => {
    const spy = vi.spyOn(console, 'debug').mockImplementation(() => {})
    const client = new CinetPayClient({
      credentials: { CI: { apiKey: 'k', apiPassword: 'p' } },
      baseUrl: BASE_URL,
      debug: true,
    })
    await client.balance.get('CI')
    expect(spy).toHaveBeenCalled()
    const allCalls = spy.mock.calls.map(c => c[0])
    expect(allCalls.some(c => c.includes('[cinetpay]'))).toBe(true)
    spy.mockRestore()
  })

  it('uses custom logger', async () => {
    const logs: string[] = []
    const customLogger: Logger = {
      debug: (msg) => logs.push(`DEBUG: ${msg}`),
      warn: (msg) => logs.push(`WARN: ${msg}`),
      error: (msg) => logs.push(`ERROR: ${msg}`),
    }
    const client = new CinetPayClient({
      credentials: { CI: { apiKey: 'k', apiPassword: 'p' } },
      baseUrl: BASE_URL,
      logger: customLogger,
    })
    await client.balance.get('CI')

    expect(logs.some(l => l.includes('POST /v1/oauth/login'))).toBe(true)
    expect(logs.some(l => l.includes('GET /v1/balances'))).toBe(true)
  })

  it('sanitizes api_password in logs', async () => {
    const logs: Array<{ msg: string; data?: Record<string, unknown> }> = []
    const customLogger: Logger = {
      debug: (msg, data) => logs.push({ msg, data }),
      warn: (msg, data) => logs.push({ msg, data }),
      error: (msg, data) => logs.push({ msg, data }),
    }
    const client = new CinetPayClient({
      credentials: { CI: { apiKey: 'real-key', apiPassword: 'secret-pass' } },
      baseUrl: BASE_URL,
      logger: customLogger,
    })
    await client.balance.get('CI')

    const authLog = logs.find(l => l.msg.includes('/v1/oauth/login') && l.data?.body)
    expect(authLog).toBeDefined()
    const body = authLog!.data!.body as Record<string, unknown>
    expect(body.api_password).toBe('***')
    expect(body.api_key).toBe('***')
  })
})
