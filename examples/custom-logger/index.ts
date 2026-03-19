/**
 * Exemple logger personnalisé
 *
 * Démontre comment brancher un logger custom (ici un simple file logger)
 * et comment implémenter un TokenStore Redis.
 *
 * Usage :
 *   CINETPAY_API_KEY_CI=xxx CINETPAY_API_PASSWORD_CI=xxx npx tsx examples/custom-logger/index.ts
 */

import { writeFileSync, appendFileSync } from 'node:fs'
import {
  CinetPayClient,
  type Logger,
  type TokenStore,
  ApiError,
} from '../../src/index'

// ── Logger fichier ──

class FileLogger implements Logger {
  private path: string

  constructor(path: string) {
    this.path = path
    writeFileSync(this.path, `--- CinetPay SDK Logs (${new Date().toISOString()}) ---\n`)
  }

  debug(message: string, data?: Record<string, unknown>) {
    this.write('DEBUG', message, data)
  }

  warn(message: string, data?: Record<string, unknown>) {
    this.write('WARN', message, data)
  }

  error(message: string, data?: Record<string, unknown>) {
    this.write('ERROR', message, data)
  }

  private write(level: string, message: string, data?: Record<string, unknown>) {
    const timestamp = new Date().toISOString()
    const line = `[${timestamp}] ${level.padEnd(5)} ${message}${data ? ' ' + JSON.stringify(data) : ''}\n`
    appendFileSync(this.path, line)
    // Aussi afficher en console pour la démo
    process.stdout.write(line)
  }
}

// ── TokenStore custom (simulation Redis) ──

class MapTokenStore implements TokenStore {
  private store = new Map<string, { value: string; expiresAt: number }>()

  async get(key: string): Promise<string | null> {
    const entry = this.store.get(key)
    if (!entry) return null
    if (Date.now() >= entry.expiresAt) {
      this.store.delete(key)
      return null
    }
    console.log(`  [TokenStore] GET ${key} → cached`)
    return entry.value
  }

  async set(key: string, value: string, ttlSeconds: number): Promise<void> {
    console.log(`  [TokenStore] SET ${key} (TTL: ${ttlSeconds}s)`)
    this.store.set(key, {
      value,
      expiresAt: Date.now() + ttlSeconds * 1000,
    })
  }

  async delete(key: string): Promise<void> {
    console.log(`  [TokenStore] DEL ${key}`)
    this.store.delete(key)
  }
}

// ── Client avec logger et store custom ──

const client = new CinetPayClient({
  credentials: {
    CI: {
      apiKey: process.env.CINETPAY_API_KEY_CI!,
      apiPassword: process.env.CINETPAY_API_PASSWORD_CI!,
    },
  },
  logger: new FileLogger('/tmp/cinetpay-sdk.log'),
  tokenStore: new MapTokenStore(),
})

async function main() {
  console.log('\n━━━ Premier appel (cache miss → auth) ━━━')
  const balance1 = await client.balance.get('CI')
  console.log(`Solde: ${balance1.availableBalance} ${balance1.currency}`)

  console.log('\n━━━ Deuxième appel (cache hit) ━━━')
  const balance2 = await client.balance.get('CI')
  console.log(`Solde: ${balance2.availableBalance} ${balance2.currency}`)

  console.log('\n━━━ Révocation + troisième appel (cache miss → re-auth) ━━━')
  await client.revokeToken('CI')
  const balance3 = await client.balance.get('CI')
  console.log(`Solde: ${balance3.availableBalance} ${balance3.currency}`)

  console.log('\nLogs écrits dans /tmp/cinetpay-sdk.log')
}

main().catch((error) => {
  console.error(error instanceof ApiError ? `[${error.apiCode}] ${error.description}` : error)
  process.exit(1)
})
