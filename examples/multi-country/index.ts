/**
 * Exemple multi-pays
 *
 * Démontre l'utilisation du SDK avec plusieurs pays simultanément.
 * Chaque pays a ses propres credentials et son propre token JWT isolé.
 *
 * Usage :
 *   CINETPAY_API_KEY_CI=xxx CINETPAY_API_PASSWORD_CI=xxx \
 *   CINETPAY_API_KEY_SN=xxx CINETPAY_API_PASSWORD_SN=xxx \
 *   npx tsx examples/multi-country/index.ts
 */

import { CinetPayClient, PAYMENT_METHODS_BY_COUNTRY, ApiError } from '../../src/index'

const client = new CinetPayClient({
  credentials: {
    CI: {
      apiKey: process.env.CINETPAY_API_KEY_CI!,
      apiPassword: process.env.CINETPAY_API_PASSWORD_CI!,
    },
    SN: {
      apiKey: process.env.CINETPAY_API_KEY_SN!,
      apiPassword: process.env.CINETPAY_API_PASSWORD_SN!,
    },
  },
  debug: true,
})

async function main() {
  console.log('Pays configurés:', client.countries())

  // ── Solde de chaque pays ──
  for (const country of client.countries()) {
    try {
      const balance = await client.balance.get(country)
      console.log(`[${country}] Solde: ${balance.availableBalance} ${balance.currency}`)
    } catch (error) {
      if (error instanceof ApiError) {
        console.error(`[${country}] Erreur: ${error.apiStatus}`)
      }
    }
  }

  // ── Lister les méthodes de paiement par pays ──
  console.log('\nMéthodes de paiement disponibles:')
  for (const country of client.countries()) {
    const methods = PAYMENT_METHODS_BY_COUNTRY[country as keyof typeof PAYMENT_METHODS_BY_COUNTRY]
    if (methods) {
      console.log(`  [${country}] ${methods.join(', ')}`)
    }
  }

  // ── Paiement en Côte d'Ivoire ──
  console.log('\n━━━ Paiement CI (Orange Money) ━━━')

  const paymentCI = await client.payment.initialize(
    {
      currency: 'XOF',
      merchantTransactionId: `CI-${Date.now()}`,
      amount: 500,
      lang: 'fr',
      designation: 'Achat CI',
      clientEmail: 'client.ci@example.com',
      clientFirstName: 'Kouadio',
      clientLastName: 'Yao',
      clientPhoneNumber: '+2250707070700',
      successUrl: 'https://example.com/success',
      failedUrl: 'https://example.com/failed',
      notifyUrl: 'https://example.com/webhook',
      channel: 'PUSH',
      paymentMethod: 'OM_CI',
    },
    'CI',
  )
  console.log('CI Payment URL:', paymentCI.paymentUrl)

  // ── Paiement au Sénégal ──
  console.log('\n━━━ Paiement SN (Wave) ━━━')

  const paymentSN = await client.payment.initialize(
    {
      currency: 'XOF',
      merchantTransactionId: `SN-${Date.now()}`,
      amount: 1000,
      lang: 'fr',
      designation: 'Achat SN',
      clientEmail: 'client.sn@example.com',
      clientFirstName: 'Amadou',
      clientLastName: 'Diallo',
      clientPhoneNumber: '+221760000000',
      successUrl: 'https://example.com/success',
      failedUrl: 'https://example.com/failed',
      notifyUrl: 'https://example.com/webhook',
      channel: 'PUSH',
      paymentMethod: 'WAVE_SN',
    },
    'SN',
  )
  console.log('SN Payment URL:', paymentSN.paymentUrl)
}

main().catch((error) => {
  console.error(error instanceof ApiError ? `[${error.apiCode}] ${error.description}` : error)
  process.exit(1)
})
