import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { CinetPayClient } from '../../src/client'
import { createMockFetch } from '../helpers/mock-fetch'

describe('API key environment detection', () => {
  let originalFetch: typeof globalThis.fetch

  beforeEach(() => {
    originalFetch = globalThis.fetch
    globalThis.fetch = createMockFetch([]) as typeof fetch
  })

  afterEach(() => {
    globalThis.fetch = originalFetch
  })

  it('auto-detects sandbox URL from sk_test_ keys', () => {
    const data: Record<string, unknown>[] = []
    new CinetPayClient({
      credentials: {
        CI: { apiKey: 'sk_test_abc123', apiPassword: 'pass' },
      },
      logger: {
        debug: (_msg, d) => { if (d) data.push(d) },
        warn: vi.fn(),
        error: vi.fn(),
      },
    })
    const initLog = data.find((d) => d.baseUrl)
    expect(initLog?.baseUrl).toBe('https://api.cinetpay.net')
  })

  it('auto-detects production URL from sk_live_ keys', () => {
    const data: Record<string, unknown>[] = []
    new CinetPayClient({
      credentials: {
        CI: { apiKey: 'sk_live_abc123', apiPassword: 'pass' },
      },
      logger: {
        debug: (_msg, d) => { if (d) data.push(d) },
        warn: vi.fn(),
        error: vi.fn(),
      },
    })
    const initLog = data.find((d) => d.baseUrl)
    expect(initLog?.baseUrl).toBe('https://api.cinetpay.co')
  })

  it('warns on unknown key prefix', () => {
    const warn = vi.fn()
    new CinetPayClient({
      credentials: {
        CI: { apiKey: 'unknown_prefix_key', apiPassword: 'pass' },
      },
      logger: { debug: vi.fn(), warn, error: vi.fn() },
    })
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('does not start with'),
    )
  })

  it('errors on mixed environments (test + live)', () => {
    const error = vi.fn()
    new CinetPayClient({
      credentials: {
        CI: { apiKey: 'sk_test_ci', apiPassword: 'pass' },
        SN: { apiKey: 'sk_live_sn', apiPassword: 'pass' },
      },
      logger: { debug: vi.fn(), warn: vi.fn(), error },
    })
    expect(error).toHaveBeenCalledWith(
      expect.stringContaining('MIXED ENVIRONMENTS'),
    )
  })

  it('errors when test keys used with production URL', () => {
    const error = vi.fn()
    new CinetPayClient({
      credentials: {
        CI: { apiKey: 'sk_test_abc', apiPassword: 'pass' },
      },
      baseUrl: 'https://api.cinetpay.co',
      logger: { debug: vi.fn(), warn: vi.fn(), error },
    })
    expect(error).toHaveBeenCalledWith(
      expect.stringContaining('ENVIRONMENT MISMATCH'),
    )
  })

  it('errors when live keys used with sandbox URL', () => {
    const error = vi.fn()
    new CinetPayClient({
      credentials: {
        CI: { apiKey: 'sk_live_abc', apiPassword: 'pass' },
      },
      baseUrl: 'https://api.cinetpay.net',
      logger: { debug: vi.fn(), warn: vi.fn(), error },
    })
    expect(error).toHaveBeenCalledWith(
      expect.stringContaining('ENVIRONMENT MISMATCH'),
    )
  })

  it('no error when test keys match sandbox URL', () => {
    const error = vi.fn()
    new CinetPayClient({
      credentials: {
        CI: { apiKey: 'sk_test_abc', apiPassword: 'pass' },
      },
      baseUrl: 'https://api.cinetpay.net',
      logger: { debug: vi.fn(), warn: vi.fn(), error },
    })
    expect(error).not.toHaveBeenCalled()
  })

  it('no error when live keys match production URL', () => {
    const error = vi.fn()
    new CinetPayClient({
      credentials: {
        CI: { apiKey: 'sk_live_abc', apiPassword: 'pass' },
      },
      baseUrl: 'https://api.cinetpay.co',
      logger: { debug: vi.fn(), warn: vi.fn(), error },
    })
    expect(error).not.toHaveBeenCalled()
  })

  it('explicit baseUrl overrides auto-detection', () => {
    const data: Record<string, unknown>[] = []
    new CinetPayClient({
      credentials: {
        CI: { apiKey: 'sk_live_abc', apiPassword: 'pass' },
      },
      baseUrl: 'https://api.cinetpay.co',
      logger: {
        debug: (_msg, d) => { if (d) data.push(d) },
        warn: vi.fn(),
        error: vi.fn(),
      },
    })
    const initLog = data.find((d) => d.baseUrl)
    expect(initLog?.baseUrl).toBe('https://api.cinetpay.co')
  })
})
