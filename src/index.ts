// Main client
export { CinetPayClient } from './client'

// Types
export type {
  ClientConfig,
  CountryCredentials,
  TokenStore,
  PaymentRequest,
  PaymentResponse,
  PaymentStatus,
  PaymentDetails,
  PaymentStatusUser,
  TransferRequest,
  TransferResponse,
  TransferStatus,
  TransferStatusUser,
  Balance,
  WebhookPayload,
  WebhookUser,
} from './types/index'

export {
  DEFAULT_BASE_URL,
  PRODUCTION_BASE_URL,
  DEFAULT_TOKEN_TTL,
  DEFAULT_TIMEOUT,
  API_KEY_PREFIX_TEST,
  API_KEY_PREFIX_LIVE,
} from './types/config'

// Constants
export {
  CURRENCIES,
  CHANNELS,
  PAYMENT_METHODS,
  PAYMENT_METHODS_BY_COUNTRY,
  TRANSACTION_STATUSES,
  API_CODES,
  COUNTRY_CODES,
  isFinalStatus,
} from './constants/index'

export type {
  Currency,
  Channel,
  PaymentMethod,
  TransactionStatus,
  CountryCode,
} from './constants/index'

// Errors
export {
  CinetPayError,
  ApiError,
  AuthenticationError,
  NetworkError,
  TimeoutError,
} from './errors/index'

// Webhooks
export { verifyNotification, parseNotification } from './webhooks/notification'

// Validation
export { ValidationError } from './validation'

// Logger (for custom implementations)
export type { Logger } from './logger'
export { ConsoleLogger, NoopLogger } from './logger'

// Token store (for custom implementations)
export { MemoryTokenStore } from './auth/token-store'
