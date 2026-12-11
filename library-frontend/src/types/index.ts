import type { components, paths } from '../api/schema'

type Schemas = components['schemas']
type JsonBody<T> = T extends { content: { 'application/json': infer U } } ? U : never

// Core resources
export type Book = Schemas['Book']
export type BookInput = Schemas['BookInput']
export type BookPatch = Schemas['BookPatch']
export type Member = Schemas['Member']
export type MemberInput = Schemas['MemberInput']
export type MemberPatch = Schemas['MemberPatch']
export type MemberType = Schemas['MemberType']
export type Loan = Schemas['Loan']
export type LoanInput = Schemas['LoanInput']
export type LoanStatus = Schemas['LoanStatus']
export type Reservation = Schemas['Reservation']
export type ReservationInput = Schemas['ReservationInput']
export type Fine = Schemas['Fine']
export type FineStatus = Schemas['FineStatus']
export type Category = Schemas['Category']
export type CategoryInput = Schemas['CategoryInput']
export type Author = Schemas['Author']
export type AuthorInput = Schemas['AuthorInput']
export type Notification = Schemas['Notification']
export type NotificationInput = Schemas['NotificationInput']
export type EmailNotificationInput = Schemas['EmailNotificationInput']
export type SmsNotificationInput = Schemas['SmsNotificationInput']

// Auth
export type LoginRequest = Schemas['LoginRequest']
export type LoginResponse = Schemas['LoginResponse']
export type Role = NonNullable<LoginResponse['role']>

// Errors and paging
export type ApiError = Schemas['Error']
export type PageMeta = Schemas['PageMeta']
export type Paged<T> = { data?: T[]; meta?: PageMeta }

// AI
export type DemandForecast = Schemas['DemandForecast']
export type CategorizeRequest = Schemas['CategorizeRequest']
export type CategorizeResponse = Schemas['CategorizeResponse']
export type CategorySuggestion = Schemas['CategorySuggestion']
export type ChatRequest = Schemas['ChatRequest']
export type ChatResponse = Schemas['ChatResponse']

// Inline schemas (no component name in the spec), taken from the paths
export type FineCalculation = JsonBody<
  paths['/fines/calculate']['post']['responses']['200']
>
export type PayFineRequest = NonNullable<
  JsonBody<NonNullable<paths['/fines/{fineId}/pay']['post']['requestBody']>>
>
export type MpesaInitiateRequest = JsonBody<
  NonNullable<paths['/payments/mpesa/initiate']['post']['requestBody']>
>
export type MpesaInitiateResponse = JsonBody<
  paths['/payments/mpesa/initiate']['post']['responses']['202']
>
export type StudentVerification = JsonBody<
  paths['/external/students/verify']['get']['responses']['200']
>
export type HealthStatus = JsonBody<paths['/health']['get']['responses']['200']>
