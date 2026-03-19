export const AUTH_SUCCESS = {
  code: 200,
  status: 'OK',
  access_token: 'test-jwt-token-abc123',
  token_type: 'bearer',
  expires_in: 86400,
}

export const AUTH_ERROR = {
  code: 1005,
  status: 'INVALID_CREDENTIALS',
  description: 'The requested service needs credentials, but the ones provided were invalid.',
}

export const PAYMENT_INIT_SUCCESS = {
  code: 200,
  status: 'OK',
  payment_token: '1ef969cf5da467dc98c70242f6c351d52eb3ff889b0f4f9e94078a1a0da6a2a3',
  notify_token: '382a2329ae0647f896fa70283fa087cc',
  transaction_id: '4c9a7225819943fe9f1eab6ef5b573a5',
  merchant_transaction_id: 'MY-ORDER-001',
  payment_url: 'https://secure.sandbox.cinetpay.net/payment/abc123',
  details: {
    code: 2001,
    status: 'INITIATED',
    message: 'Veuillez cliquer sur le lien pour continuer le paiement',
    must_be_redirected: true,
  },
}

export const PAYMENT_STATUS_SUCCESS = {
  code: 100,
  status: 'SUCCESS',
  merchant_transaction_id: 'MY-ORDER-001',
  transaction_id: '3de579e7ec43451a9463d45d21a4cf48',
  user: {
    name: 'Doe John',
    email: 'john.doe@gmail.com',
    phone_number: '+2250707000000',
  },
}

export const TRANSFER_PENDING = {
  code: 2002,
  status: 'PENDING',
  merchant_transaction_id: 'TRANSFER-001',
  transaction_id: 'dc1f6d3d-432f-4333-924e-714df5e53dfa',
  notify_token: '8fecf943b2484d50815b9980331dd53e',
  amount: '200',
  fee_amount: '0',
  phone_number: '+2250707200200',
  currency: 'XOF',
}

export const TRANSFER_STATUS_SUCCESS = {
  code: 100,
  status: 'SUCCESS',
  merchant_transaction_id: 'TRANSFER-001',
  transaction_id: '3794955185b04d32956cfb65cd8b744f',
  amount: '100',
  fee_amount: '2',
  user: {
    name: 'Account Test',
    email: 'customer@pmt.com',
    phone_number: '+2250101002201',
  },
}

export const BALANCE_SUCCESS = {
  code: 200,
  status: 'OK',
  available_balance: '249711.74',
  currency: 'XOF',
}

export const EXPIRED_TOKEN_RESPONSE = {
  code: 1003,
  status: 'EXPIRED_TOKEN',
  description: 'The authentication token has expired',
}

export const WEBHOOK_PAYLOAD = {
  notify_token: '4bbd93ce1824ca005b8df92069a6b56cca005b8',
  merchant_transaction_id: '63e0fe766f390',
  transaction_id: '50901a80c84b4edcb4f50ae864bfa7c5',
  user: {
    name: 'Jaqn HGHAR',
    email: 'jaqen@gmail.com',
    phone_number: '+2250700356615',
  },
}
