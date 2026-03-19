import { describe, it, expect } from 'vitest'
import {
  CinetPayError,
  ApiError,
  AuthenticationError,
  NetworkError,
  TimeoutError,
} from '../../src/errors/index'

describe('CinetPayError', () => {
  it('is an instance of Error', () => {
    const err = new CinetPayError('test')
    expect(err).toBeInstanceOf(Error)
    expect(err.name).toBe('CinetPayError')
  })
})

describe('ApiError', () => {
  it('extends CinetPayError with apiCode and apiStatus', () => {
    const err = new ApiError(1005, 'INVALID_CREDENTIALS', 'Bad creds')
    expect(err).toBeInstanceOf(CinetPayError)
    expect(err.apiCode).toBe(1005)
    expect(err.apiStatus).toBe('INVALID_CREDENTIALS')
    expect(err.description).toBe('Bad creds')
    expect(err.message).toContain('1005')
  })

  it('fromResponse builds from raw API response', () => {
    const err = ApiError.fromResponse({
      code: 1200,
      status: 'TRANSACTION_EXIST',
      description: 'La transaction existe déjà',
    })
    expect(err.apiCode).toBe(1200)
    expect(err.apiStatus).toBe('TRANSACTION_EXIST')
  })
})

describe('AuthenticationError', () => {
  it('extends CinetPayError', () => {
    const err = new AuthenticationError()
    expect(err).toBeInstanceOf(CinetPayError)
    expect(err.name).toBe('AuthenticationError')
  })
})

describe('NetworkError', () => {
  it('wraps a cause', () => {
    const cause = new Error('ECONNREFUSED')
    const err = new NetworkError('Request failed', cause)
    expect(err).toBeInstanceOf(CinetPayError)
    expect(err.cause).toBe(cause)
  })
})

describe('TimeoutError', () => {
  it('includes timeout duration in message', () => {
    const err = new TimeoutError(30000)
    expect(err.message).toContain('30000')
  })
})
