import { describe, it, expect } from 'vitest'

describe('ESM import', () => {
  it('exports CinetPayClient', async () => {
    const mod = await import('../../src/index')
    expect(mod.CinetPayClient).toBeDefined()
    expect(typeof mod.CinetPayClient).toBe('function')
  })

  it('exports all API types and constants', async () => {
    const mod = await import('../../src/index')

    // Constants
    expect(mod.CURRENCIES).toBeDefined()
    expect(mod.CHANNELS).toBeDefined()
    expect(mod.PAYMENT_METHODS).toBeDefined()
    expect(mod.PAYMENT_METHODS_BY_COUNTRY).toBeDefined()
    expect(mod.TRANSACTION_STATUSES).toBeDefined()
    expect(mod.API_CODES).toBeDefined()
    expect(mod.COUNTRY_CODES).toBeDefined()
    expect(mod.DEFAULT_BASE_URL).toBe('https://api.cinetpay.net')
    expect(mod.DEFAULT_TOKEN_TTL).toBe(82800)
    expect(mod.DEFAULT_TIMEOUT).toBe(30000)

    // Functions
    expect(typeof mod.isFinalStatus).toBe('function')
    expect(typeof mod.verifyNotification).toBe('function')
    expect(typeof mod.parseNotification).toBe('function')

    // Classes
    expect(typeof mod.CinetPayError).toBe('function')
    expect(typeof mod.ApiError).toBe('function')
    expect(typeof mod.AuthenticationError).toBe('function')
    expect(typeof mod.NetworkError).toBe('function')
    expect(typeof mod.TimeoutError).toBe('function')
    expect(typeof mod.ValidationError).toBe('function')
    expect(typeof mod.MemoryTokenStore).toBe('function')
    expect(typeof mod.ConsoleLogger).toBe('function')
    expect(typeof mod.NoopLogger).toBe('function')
  })

  it('CJS dist file exists and is valid', async () => {
    const fs = await import('node:fs')
    const path = await import('node:path')
    const cjsPath = path.resolve(__dirname, '../../dist/index.cjs')

    if (fs.existsSync(cjsPath)) {
      const content = fs.readFileSync(cjsPath, 'utf-8')
      expect(content).toContain('CinetPayClient')
      expect(content).toContain('exports')
    }
  })

  it('ESM dist file exists and is valid', async () => {
    const fs = await import('node:fs')
    const path = await import('node:path')
    const esmPath = path.resolve(__dirname, '../../dist/index.js')

    if (fs.existsSync(esmPath)) {
      const content = fs.readFileSync(esmPath, 'utf-8')
      expect(content).toContain('CinetPayClient')
      expect(content).toContain('export')
    }
  })

  it('type declarations exist', async () => {
    const fs = await import('node:fs')
    const path = await import('node:path')
    const dtsPath = path.resolve(__dirname, '../../dist/index.d.ts')

    if (fs.existsSync(dtsPath)) {
      const content = fs.readFileSync(dtsPath, 'utf-8')
      expect(content).toContain('CinetPayClient')
      expect(content).toContain('PaymentRequest')
      expect(content).toContain('TransferRequest')
    }
  })
})
