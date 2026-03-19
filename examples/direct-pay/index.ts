/**
 * Exemple paiement direct (sans redirection)
 *
 * Le paiement direct permet de finaliser le paiement sans rediriger
 * le client vers la passerelle CinetPay. Le flux reste dans votre app.
 *
 * Prérequis : le mode direct doit être activé sur votre compte CinetPay.
 *
 * Usage :
 *   CINETPAY_API_KEY_CI=xxx CINETPAY_API_PASSWORD_CI=xxx npx tsx examples/direct-pay/index.ts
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
  console.log('\n━━━ Paiement direct (Orange Money CI) ━━━')

  const payment = await client.payment.initialize(
    {
      currency: 'XOF',
      merchantTransactionId: `DIRECT-${Date.now()}`,
      amount: 500,
      lang: 'fr',
      designation: 'Paiement direct OTP',
      clientEmail: 'client@example.com',
      clientFirstName: 'Jean',
      clientLastName: 'Dupont',
      clientPhoneNumber: '+2250707070700',
      successUrl: 'https://example.com/success',
      failedUrl: 'https://example.com/failed',
      notifyUrl: 'https://example.com/webhook',
      channel: 'PUSH',

      // ── Paramètres paiement direct ──
      directPay: true,
      paymentMethod: 'OM_CI',
      otpCode: '1234', // Code OTP saisi par le client
    },
    'CI',
  )

  console.log('Details:', payment.details)

  // Vérifier si le client doit être redirigé malgré le mode direct
  if (payment.details.mustBeRedirected) {
    console.log('Redirection nécessaire:', payment.paymentUrl)
    return
  }

  // Vérifier le statut direct
  switch (payment.details.status) {
    case 'SUCCESS':
      console.log('Paiement réussi immédiatement !')
      break

    case 'INITIATED':
    case 'PENDING':
      console.log('Paiement en cours... Message:', payment.details.message)

      // Polling du statut (en production, utiliser le webhook)
      let attempts = 0
      while (attempts < 10) {
        await new Promise((r) => setTimeout(r, 3000))
        attempts++

        const status = await client.payment.getStatus(
          payment.transactionId,
          'CI',
        )
        console.log(`  Tentative ${attempts}: ${status.status}`)

        if (isFinalStatus(status.status)) {
          console.log(
            status.status === 'SUCCESS'
              ? 'Paiement confirmé !'
              : `Paiement échoué: ${status.status}`,
          )
          break
        }
      }
      break

    case 'FAILED':
      console.log('Paiement échoué:', payment.details.message)
      break
  }
}

main().catch((error) => {
  if (error instanceof ApiError) {
    console.error(`API Error [${error.apiCode}]: ${error.description}`)
  } else {
    console.error(error)
  }
  process.exit(1)
})
