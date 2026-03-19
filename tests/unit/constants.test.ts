import { describe, it, expect } from 'vitest'
import {
  CURRENCIES,
  CHANNELS,
  PAYMENT_METHODS,
  PAYMENT_METHODS_BY_COUNTRY,
  TRANSACTION_STATUSES,
  API_CODES,
  COUNTRY_CODES,
  isFinalStatus,
} from '../../src/constants/index'

describe('constants', () => {
  it('currencies include XOF, XAF, GNF, CDF, USD', () => {
    expect(CURRENCIES.XOF).toBe('XOF')
    expect(CURRENCIES.XAF).toBe('XAF')
    expect(CURRENCIES.GNF).toBe('GNF')
    expect(CURRENCIES.CDF).toBe('CDF')
    expect(CURRENCIES.USD).toBe('USD')
  })

  it('channels include PUSH, OTP, QRCODE', () => {
    expect(Object.values(CHANNELS)).toEqual(['PUSH', 'OTP', 'QRCODE'])
  })

  it('payment methods grouped by country', () => {
    expect(PAYMENT_METHODS_BY_COUNTRY.CI).toContain('OM_CI')
    expect(PAYMENT_METHODS_BY_COUNTRY.SN).toContain('WAVE_SN')
    expect(PAYMENT_METHODS_BY_COUNTRY.CD).toContain('MPESA_CD')
  })

  it('all payment methods in groups exist in PAYMENT_METHODS', () => {
    for (const methods of Object.values(PAYMENT_METHODS_BY_COUNTRY)) {
      for (const m of methods) {
        expect(Object.values(PAYMENT_METHODS)).toContain(m)
      }
    }
  })

  it('country codes has 10 countries', () => {
    expect(COUNTRY_CODES).toHaveLength(10)
    expect(COUNTRY_CODES).toContain('CI')
    expect(COUNTRY_CODES).toContain('SN')
  })
})

describe('isFinalStatus', () => {
  it('SUCCESS is final', () => expect(isFinalStatus('SUCCESS')).toBe(true))
  it('FAILED is final', () => expect(isFinalStatus('FAILED')).toBe(true))
  it('TRANSACTION_EXIST is final', () => expect(isFinalStatus('TRANSACTION_EXIST')).toBe(true))
  it('INSUFFICIENT_BALANCE is final', () => expect(isFinalStatus('INSUFFICIENT_BALANCE')).toBe(true))
  it('PENDING is not final', () => expect(isFinalStatus('PENDING')).toBe(false))
  it('INITIATED is not final', () => expect(isFinalStatus('INITIATED')).toBe(false))
})

describe('API_CODES', () => {
  it('maps numeric codes to statuses', () => {
    expect(API_CODES[200]).toBe('OK')
    expect(API_CODES[100]).toBe('SUCCESS')
    expect(API_CODES[2010]).toBe('FAILED')
    expect(API_CODES[1005]).toBe('INVALID_CREDENTIALS')
  })
})
