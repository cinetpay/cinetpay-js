/**
 * Exemple Express — Webhook + Paiement
 *
 * Démontre :
 * 1. Créer un paiement via une route POST /pay
 * 2. Recevoir et vérifier les notifications webhook POST /webhook
 * 3. Protection anti-replay avec un Set en mémoire
 *
 * Usage :
 *   npm install express
 *   CINETPAY_API_KEY_CI=xxx CINETPAY_API_PASSWORD_CI=xxx npx tsx examples/express-webhook/index.ts
 */

import express from 'express'
import {
  CinetPayClient,
  parseNotification,
  verifyNotification,
  isFinalStatus,
  ApiError,
  ValidationError,
} from '../../src/index'

const app = express()
app.use(express.json())

// ── Client CinetPay ──

const client = new CinetPayClient({
  credentials: {
    CI: {
      apiKey: process.env.CINETPAY_API_KEY_CI!,
      apiPassword: process.env.CINETPAY_API_PASSWORD_CI!,
    },
  },
  debug: true,
})

// ── Stockage en mémoire (utiliser une BDD en production) ──

const pendingPayments = new Map<string, string>() // merchantTransactionId → notifyToken
const processedTransactions = new Set<string>()    // Anti-replay

// ── Routes ──

/**
 * POST /pay
 * Body: { amount: number, orderId: string, email: string, firstName: string, lastName: string }
 */
app.post('/pay', async (req, res) => {
  try {
    const { amount, orderId, email, firstName, lastName } = req.body

    const payment = await client.payment.initialize(
      {
        currency: 'XOF',
        merchantTransactionId: orderId,
        amount,
        lang: 'fr',
        designation: `Commande ${orderId}`,
        clientEmail: email,
        clientFirstName: firstName,
        clientLastName: lastName,
        successUrl: `${req.protocol}://${req.get('host')}/success`,
        failedUrl: `${req.protocol}://${req.get('host')}/failed`,
        notifyUrl: `${req.protocol}://${req.get('host')}/webhook`,
        channel: 'PUSH',
      },
      'CI',
    )

    // Stocker le notifyToken pour vérification webhook
    pendingPayments.set(orderId, payment.notifyToken)

    res.json({
      paymentUrl: payment.paymentUrl,
      transactionId: payment.transactionId,
    })
  } catch (error) {
    if (error instanceof ValidationError) {
      res.status(400).json({ error: error.message })
    } else if (error instanceof ApiError) {
      res.status(502).json({
        error: error.apiStatus,
        description: error.description,
      })
    } else {
      res.status(500).json({ error: 'Internal server error' })
    }
  }
})

/**
 * POST /webhook
 * Reçoit les notifications CinetPay (statut final de paiement)
 */
app.post('/webhook', async (req, res) => {
  try {
    // 1. Parser la notification
    const notification = parseNotification(req.body)
    console.log('Webhook received for:', notification.transactionId)

    // 2. Protection anti-replay
    if (processedTransactions.has(notification.transactionId)) {
      console.log('Already processed, ignoring')
      return res.status(200).send('Already processed')
    }

    // 3. Vérifier le notify_token
    const expectedToken = pendingPayments.get(notification.merchantTransactionId)
    if (!expectedToken || !verifyNotification(expectedToken, notification.notifyToken)) {
      console.warn('Invalid notify_token!')
      return res.status(401).send('Invalid token')
    }

    // 4. Confirmer le statut auprès de CinetPay
    const status = await client.payment.getStatus(
      notification.transactionId,
      'CI',
    )

    console.log('Transaction status:', status.status)

    if (isFinalStatus(status.status)) {
      processedTransactions.add(notification.transactionId)
      pendingPayments.delete(notification.merchantTransactionId)

      if (status.status === 'SUCCESS') {
        console.log('Paiement confirmé ! Livrer la commande.')
        // TODO: Mettre à jour votre BDD, envoyer un email, etc.
      } else {
        console.log('Paiement échoué.')
      }
    }

    res.status(200).send('OK')
  } catch (error) {
    console.error('Webhook error:', error)
    res.status(500).send('Error')
  }
})

// ── Pages de redirection ──

app.get('/success', (_req, res) => {
  res.send('<h1>Paiement réussi !</h1><p>Merci pour votre achat.</p>')
})

app.get('/failed', (_req, res) => {
  res.send('<h1>Paiement échoué</h1><p>Veuillez réessayer.</p>')
})

// ── Démarrage ──

const PORT = process.env.PORT ?? 3000
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`)
  console.log(`  POST /pay     → Créer un paiement`)
  console.log(`  POST /webhook → Recevoir les notifications CinetPay`)
})
