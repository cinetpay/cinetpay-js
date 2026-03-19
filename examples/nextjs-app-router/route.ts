/**
 * Exemple Next.js App Router — API Routes
 *
 * Fichier à placer dans : app/api/cinetpay/route.ts
 *
 * Démontre :
 * - POST /api/cinetpay → Créer un paiement
 * - GET  /api/cinetpay?id=xxx → Vérifier le statut
 */

import { NextResponse } from 'next/server'
import { CinetPayClient, ApiError, ValidationError } from 'cinetpay-js'

// Instancier le client une seule fois (réutilisé entre les requêtes)
const client = new CinetPayClient({
  credentials: {
    CI: {
      apiKey: process.env.CINETPAY_API_KEY_CI!,
      apiPassword: process.env.CINETPAY_API_PASSWORD_CI!,
    },
  },
  baseUrl: process.env.CINETPAY_BASE_URL ?? 'https://api.cinetpay.net',
  forceIPv4: true,
})

// ── POST /api/cinetpay — Créer un paiement ──

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const { amount, orderId, email, firstName, lastName, phone } = body

    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'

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
        clientPhoneNumber: phone,
        successUrl: `${appUrl}/orders/${orderId}/success`,
        failedUrl: `${appUrl}/orders/${orderId}/failed`,
        notifyUrl: `${appUrl}/api/cinetpay/webhook`,
        channel: 'PUSH',
      },
      'CI',
    )

    // TODO: Sauvegarder payment.notifyToken en BDD pour le webhook

    return NextResponse.json({
      paymentUrl: payment.paymentUrl,
      transactionId: payment.transactionId,
    })
  } catch (error) {
    if (error instanceof ValidationError) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }
    if (error instanceof ApiError) {
      return NextResponse.json(
        { error: error.apiStatus, description: error.description },
        { status: 502 },
      )
    }
    return NextResponse.json({ error: 'Internal error' }, { status: 500 })
  }
}

// ── GET /api/cinetpay?id=xxx — Vérifier le statut ──

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const id = searchParams.get('id')

  if (!id) {
    return NextResponse.json({ error: 'Missing id parameter' }, { status: 400 })
  }

  try {
    const status = await client.payment.getStatus(id, 'CI')
    return NextResponse.json(status)
  } catch (error) {
    if (error instanceof ApiError) {
      return NextResponse.json(
        { error: error.apiStatus, description: error.description },
        { status: error.apiCode === 404 ? 404 : 502 },
      )
    }
    return NextResponse.json({ error: 'Internal error' }, { status: 500 })
  }
}
