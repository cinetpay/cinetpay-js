import { describe, it, expect } from 'vitest'
import { verifyNotification, parseNotification } from '../../src/webhooks/notification'
import { WEBHOOK_PAYLOAD } from '../helpers/fixtures'

describe('verifyNotification', () => {
  it('returns true for matching tokens', () => {
    expect(verifyNotification('abc123', 'abc123')).toBe(true)
  })

  it('returns false for different tokens', () => {
    expect(verifyNotification('abc123', 'abc124')).toBe(false)
  })

  it('returns false for different lengths', () => {
    expect(verifyNotification('abc', 'abcdef')).toBe(false)
  })

  it('returns true for empty strings', () => {
    expect(verifyNotification('', '')).toBe(true)
  })
})

describe('parseNotification', () => {
  it('parses a valid webhook payload object', () => {
    const result = parseNotification(WEBHOOK_PAYLOAD)
    expect(result.notifyToken).toBe(WEBHOOK_PAYLOAD.notify_token)
    expect(result.transactionId).toBe(WEBHOOK_PAYLOAD.transaction_id)
    expect(result.merchantTransactionId).toBe(WEBHOOK_PAYLOAD.merchant_transaction_id)
    expect(result.user?.name).toBe('Jaqn HGHAR')
  })

  it('parses a JSON string', () => {
    const result = parseNotification(JSON.stringify(WEBHOOK_PAYLOAD))
    expect(result.notifyToken).toBe(WEBHOOK_PAYLOAD.notify_token)
  })

  it('throws on missing notify_token', () => {
    expect(() =>
      parseNotification({ transaction_id: 'abc' }),
    ).toThrow('Invalid webhook payload')
  })

  it('throws on missing transaction_id', () => {
    expect(() =>
      parseNotification({ notify_token: 'abc' }),
    ).toThrow('Invalid webhook payload')
  })
})
