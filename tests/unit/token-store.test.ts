import { describe, it, expect, vi } from 'vitest'
import { MemoryTokenStore } from '../../src/auth/token-store'

describe('MemoryTokenStore', () => {
  it('stores and retrieves a token', () => {
    const store = new MemoryTokenStore()
    store.set('key1', 'token-value', 3600)
    expect(store.get('key1')).toBe('token-value')
  })

  it('returns null for missing key', () => {
    const store = new MemoryTokenStore()
    expect(store.get('nonexistent')).toBeNull()
  })

  it('deletes a token', () => {
    const store = new MemoryTokenStore()
    store.set('key1', 'token-value', 3600)
    store.delete('key1')
    expect(store.get('key1')).toBeNull()
  })

  it('evicts expired tokens on read', () => {
    vi.useFakeTimers()
    const store = new MemoryTokenStore()

    store.set('key1', 'token-value', 1) // 1 second TTL
    expect(store.get('key1')).toBe('token-value')

    vi.advanceTimersByTime(1500) // 1.5 seconds
    expect(store.get('key1')).toBeNull()

    vi.useRealTimers()
  })

  it('isolates different keys', () => {
    const store = new MemoryTokenStore()
    store.set('ci', 'token-ci', 3600)
    store.set('sn', 'token-sn', 3600)
    expect(store.get('ci')).toBe('token-ci')
    expect(store.get('sn')).toBe('token-sn')
  })
})
