/**
 * Exemple transfert d'argent
 *
 * Démontre l'envoi d'argent vers un numéro mobile money
 * et la vérification du statut du transfert.
 *
 * Usage :
 *   CINETPAY_API_KEY_CI=xxx CINETPAY_API_PASSWORD_CI=xxx npx tsx examples/transfer/index.ts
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
  // ── 1. Vérifier le solde avant transfert ──
  console.log('\n━━━ Solde avant transfert ━━━')
  const balanceBefore = await client.balance.get('CI')
  console.log(`Solde: ${balanceBefore.availableBalance} ${balanceBefore.currency}`)

  // ── 2. Effectuer le transfert ──
  console.log('\n━━━ Transfert Orange Money CI ━━━')

  const transfer = await client.transfer.create(
    {
      currency: 'XOF',
      merchantTransactionId: `TR-${Date.now()}`,
      phoneNumber: '+2250707000001', // Numéro de test sandbox
      amount: 500,
      paymentMethod: 'OM_CI',
      reason: 'Remboursement commande #1234',
      notifyUrl: 'https://example.com/webhook-transfer',
    },
    'CI',
  )

  console.log('Status:', transfer.status)
  console.log('Transaction ID:', transfer.transactionId)
  console.log('Amount:', transfer.amount, transfer.currency)
  console.log('Fees:', transfer.feeAmount)

  // ── 3. Vérifier le statut ──
  if (!isFinalStatus(transfer.status)) {
    console.log('\n━━━ Attente du statut final ━━━')

    let attempts = 0
    while (attempts < 10) {
      await new Promise((r) => setTimeout(r, 3000))
      attempts++

      const status = await client.transfer.getStatus(
        transfer.transactionId,
        'CI',
      )
      console.log(`  Tentative ${attempts}: ${status.status}`)

      if (isFinalStatus(status.status)) {
        if (status.status === 'SUCCESS') {
          console.log(`Transfert réussi ! Frais: ${status.feeAmount} ${transfer.currency}`)
        } else {
          console.log(`Transfert échoué: ${status.status}`)
        }
        break
      }
    }
  }

  // ── 4. Vérifier le solde après ──
  console.log('\n━━━ Solde après transfert ━━━')
  const balanceAfter = await client.balance.get('CI')
  console.log(`Solde: ${balanceAfter.availableBalance} ${balanceAfter.currency}`)
}

main().catch((error) => {
  if (error instanceof ApiError) {
    console.error(`API Error [${error.apiCode}]: ${error.description}`)
  } else {
    console.error(error)
  }
  process.exit(1)
})
