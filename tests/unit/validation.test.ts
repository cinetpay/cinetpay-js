import { describe, it, expect } from 'vitest'
import { validatePaymentRequest, validateTransferRequest, ValidationError } from '../../src/validation'
import type { PaymentRequest } from '../../src/types/payment'
import type { TransferRequest } from '../../src/types/transfer'

const validPayment: PaymentRequest = {
  currency: 'XOF',
  merchantTransactionId: 'ORDER-001',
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
}

const validTransfer: TransferRequest = {
  currency: 'XOF',
  merchantTransactionId: 'TRANSFER-001',
  phoneNumber: '+2250707000001',
  amount: 500,
  paymentMethod: 'OM_CI',
  reason: 'Test transfer',
  notifyUrl: 'https://example.com/notify',
}

describe('validatePaymentRequest', () => {
  it('passes with valid data', () => {
    expect(() => validatePaymentRequest(validPayment)).not.toThrow()
  })

  it('rejects invalid currency', () => {
    expect(() =>
      validatePaymentRequest({ ...validPayment, currency: 'EUR' as any }),
    ).toThrow(ValidationError)
    expect(() =>
      validatePaymentRequest({ ...validPayment, currency: 'EUR' as any }),
    ).toThrow('[currency]')
  })

  it('rejects amount below minimum', () => {
    expect(() =>
      validatePaymentRequest({ ...validPayment, amount: 50 }),
    ).toThrow('[amount]')
  })

  it('rejects amount above maximum', () => {
    expect(() =>
      validatePaymentRequest({ ...validPayment, amount: 3_000_000 }),
    ).toThrow('[amount]')
  })

  it('rejects float amount (CFA has no sub-units)', () => {
    expect(() =>
      validatePaymentRequest({ ...validPayment, amount: 100.5 }),
    ).toThrow('[amount]')
  })

  it('rejects negative amount', () => {
    expect(() =>
      validatePaymentRequest({ ...validPayment, amount: -100 }),
    ).toThrow('[amount]')
  })

  it('rejects merchantTransactionId too long', () => {
    expect(() =>
      validatePaymentRequest({
        ...validPayment,
        merchantTransactionId: 'A'.repeat(31),
      }),
    ).toThrow('[merchantTransactionId]')
  })

  it('rejects empty merchantTransactionId', () => {
    expect(() =>
      validatePaymentRequest({ ...validPayment, merchantTransactionId: '' }),
    ).toThrow('[merchantTransactionId]')
  })

  it('rejects invalid email', () => {
    expect(() =>
      validatePaymentRequest({ ...validPayment, clientEmail: 'not-an-email' }),
    ).toThrow('[clientEmail]')
  })

  it('rejects firstName too short', () => {
    expect(() =>
      validatePaymentRequest({ ...validPayment, clientFirstName: 'A' }),
    ).toThrow('[clientFirstName]')
  })

  it('rejects URLs too long', () => {
    const longUrl = 'https://example.com/' + 'a'.repeat(120)
    expect(() =>
      validatePaymentRequest({ ...validPayment, successUrl: longUrl }),
    ).toThrow('[successUrl]')
  })

  it('rejects URLs without protocol', () => {
    expect(() =>
      validatePaymentRequest({ ...validPayment, notifyUrl: 'example.com/notify' }),
    ).toThrow('[notifyUrl]')
  })

  it('rejects invalid channel', () => {
    expect(() =>
      validatePaymentRequest({ ...validPayment, channel: 'SMS' as any }),
    ).toThrow('[channel]')
  })

  it('rejects invalid paymentMethod', () => {
    expect(() =>
      validatePaymentRequest({ ...validPayment, paymentMethod: 'FAKE_OP' as any }),
    ).toThrow('[paymentMethod]')
  })

  it('rejects invalid phone number format', () => {
    expect(() =>
      validatePaymentRequest({ ...validPayment, clientPhoneNumber: '0707000000' }),
    ).toThrow('[clientPhoneNumber]')
  })

  it('accepts valid phone number', () => {
    expect(() =>
      validatePaymentRequest({ ...validPayment, clientPhoneNumber: '+2250707000000' }),
    ).not.toThrow()
  })

  it('rejects invalid OTP code', () => {
    expect(() =>
      validatePaymentRequest({ ...validPayment, otpCode: '12' }),
    ).toThrow('[otpCode]')
    expect(() =>
      validatePaymentRequest({ ...validPayment, otpCode: 'abcdef' }),
    ).toThrow('[otpCode]')
  })

  it('accepts valid OTP code', () => {
    expect(() =>
      validatePaymentRequest({ ...validPayment, otpCode: '1234' }),
    ).not.toThrow()
    expect(() =>
      validatePaymentRequest({ ...validPayment, otpCode: '123456' }),
    ).not.toThrow()
  })

  it('rejects directPay without phoneNumber', () => {
    expect(() =>
      validatePaymentRequest({
        ...validPayment,
        directPay: true,
        paymentMethod: 'OM_CI',
      }),
    ).toThrow('[clientPhoneNumber]')
  })

  it('rejects directPay without paymentMethod', () => {
    expect(() =>
      validatePaymentRequest({
        ...validPayment,
        directPay: true,
        clientPhoneNumber: '+2250707000000',
      }),
    ).toThrow('[paymentMethod]')
  })

  it('accepts valid directPay request', () => {
    expect(() =>
      validatePaymentRequest({
        ...validPayment,
        directPay: true,
        paymentMethod: 'OM_CI',
        clientPhoneNumber: '+2250707000000',
        otpCode: '1234',
      }),
    ).not.toThrow()
  })

  it('ValidationError is an instance of TypeError', () => {
    try {
      validatePaymentRequest({ ...validPayment, amount: -1 })
    } catch (e) {
      expect(e).toBeInstanceOf(TypeError)
      expect(e).toBeInstanceOf(ValidationError)
      expect((e as ValidationError).name).toBe('ValidationError')
    }
  })
})

describe('validateTransferRequest', () => {
  it('passes with valid data', () => {
    expect(() => validateTransferRequest(validTransfer)).not.toThrow()
  })

  it('rejects invalid currency', () => {
    expect(() =>
      validateTransferRequest({ ...validTransfer, currency: 'EUR' as any }),
    ).toThrow('[currency]')
  })

  it('rejects amount below minimum', () => {
    expect(() =>
      validateTransferRequest({ ...validTransfer, amount: 50 }),
    ).toThrow('[amount]')
  })

  it('rejects amount above maximum', () => {
    expect(() =>
      validateTransferRequest({ ...validTransfer, amount: 2_000_000 }),
    ).toThrow('[amount]')
  })

  it('rejects invalid phone number', () => {
    expect(() =>
      validateTransferRequest({ ...validTransfer, phoneNumber: '0707000001' }),
    ).toThrow('[phoneNumber]')
  })

  it('rejects invalid paymentMethod', () => {
    expect(() =>
      validateTransferRequest({ ...validTransfer, paymentMethod: 'FAKE' as any }),
    ).toThrow('[paymentMethod]')
  })

  it('rejects empty reason', () => {
    expect(() =>
      validateTransferRequest({ ...validTransfer, reason: '' }),
    ).toThrow('[reason]')
  })

  it('rejects notifyUrl without protocol', () => {
    expect(() =>
      validateTransferRequest({ ...validTransfer, notifyUrl: 'example.com' }),
    ).toThrow('[notifyUrl]')
  })

  it('rejects merchantTransactionId too long', () => {
    expect(() =>
      validateTransferRequest({
        ...validTransfer,
        merchantTransactionId: 'X'.repeat(31),
      }),
    ).toThrow('[merchantTransactionId]')
  })
})
