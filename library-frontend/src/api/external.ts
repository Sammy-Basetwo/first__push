import { api } from './client'
import type {
  BookInput,
  MpesaInitiateRequest,
  MpesaInitiateResponse,
  StudentVerification,
} from '../types'

/** Public (no token). Asks the student registry if a regNo is enrolled. */
export const verifyStudentEnrollment = async (regNo: string) =>
  (
    await api.get<StudentVerification>(
      `/external/students/verify?regNo=${encodeURIComponent(regNo)}`,
    )
  ).data

/** Sends an M-Pesa prompt to the phone. 202 means "asked", not "paid". */
export const initiateMpesaPayment = async (input: MpesaInitiateRequest) =>
  (await api.post<MpesaInitiateResponse>('/payments/mpesa/initiate', input)).data

/** Book details for the "Auto-fill" button. 404 = ISBN not found. */
export const lookupBookByIsbn = async (isbn: string) =>
  (await api.get<BookInput>(`/external/isbn/${encodeURIComponent(isbn)}`)).data
