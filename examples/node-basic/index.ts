/**
 * Exemple basique — Node.js / TypeScript
 *
 * Démontre le flux complet :
 * 1. Initialiser un paiement
 * 2. Vérifier le statut
 * 3. Consulter le solde
 *
 * Usage :
 *   CINETPAY_API_KEY_CI=xxx CINETPAY_API_PASSWORD_CI=xxx npx tsx examples/node-basic/index.ts
 */

import { CinetPayClient, isFinalStatus, ApiError } from '../../src/index'

const client = new CinetPayClient({
  credentials: {
    CI: {
      apiKey: process.env.CINETPAY_API_KEY_CI!,
      apiPassword: process.env.CINETPAY_API_PASSWORD_CI!,
    },
  },
  debug: true,
})

async function main() {
  // ── 1. Initialiser un paiement ──
  console.log('\n━━━ Initialisation du paiement ━━━')

  const payment = await client.payment.initialize(
    {
      currency: 'XOF',
      merchantTransactionId: `ORDER-${Date.now()}`,
      amount: 500,
      lang: 'fr',
      designation: 'Test SDK cinetpay-js',
      clientEmail: 'test@example.com',
      clientFirstName: 'Jean',
      clientLastName: 'Dupont',
      clientPhoneNumber: '+2250707070700',
      successUrl: 'https://example.com/success',
      failedUrl: 'https://example.com/failed',
      notifyUrl: 'https://example.com/webhook',
      channel: 'PUSH',
    },
    'CI',
  )

  console.log('Payment URL:', payment.paymentUrl)
  console.log('Transaction ID:', payment.transactionId)
  console.log('Notify Token:', payment.notifyToken)
  console.log('Must redirect:', payment.details.mustBeRedirected)

  // ── 2. Vérifier le statut ──
  console.log('\n━━━ Vérification du statut ━━━')

  const status = await client.payment.getStatus(
    payment.transactionId,
    'CI',
  )

  console.log('Status:', status.status)
  console.log('Final:', isFinalStatus(status.status))

  // ── 3. Consulter le solde ──
  console.log('\n━━━ Solde du compte ━━━')

  const balance = await client.balance.get('CI')
  console.log(`Solde: ${balance.availableBalance} ${balance.currency}`)
}

main().catch((error) => {
  if (error instanceof ApiError) {
    console.error(`API Error [${error.apiCode}]: ${error.apiStatus} — ${error.description}`)
  } else {
    console.error(error)
  }
  process.exit(1)
})
