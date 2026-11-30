export const ACCOUNT_CURRENCIES = ["IDR", "USD"] as const
export type AccountCurrency = (typeof ACCOUNT_CURRENCIES)[number]
export const MAX_BANK_ACCOUNTS = 6

export type BankAccount = {
  id: string
  bankName: string
  branch: string | null
  accountName: string
  accountNumber: string
  currency: AccountCurrency
  showOnInvoice: boolean
}

/** What an admin edits (mirrors the backend's updateCompanySchema). */
export type CompanyDetails = {
  name: string
  tagline: string | null
  address: string | null
  phone: string | null
  email: string | null
  website: string | null
  npwp: string | null
  bankAccounts: BankAccount[]
  signatoryName: string | null
  signatoryTitle: string | null
  invoiceNote: string | null
}

export type Company = CompanyDetails & {
  /** Short-lived signed link to the uploaded logo; null uses the built-in one. */
  logoUrl: string | null
  /** What invoices still need, e.g. ["Address", "Bank account"]. */
  missing: string[]
  updatedAt: string
  updatedBy: { id: string; name: string } | null
}

/** The details kept on an invoice when it was issued. */
export type CompanySnapshot = Omit<CompanyDetails, "bankAccounts"> & {
  bankAccounts: Omit<BankAccount, "showOnInvoice">[]
  takenAt: string
}

export type CompanyChange = {
  id: string
  fields: string[]
  changedAt: string
  changedBy: { id: string; name: string }
  before: Partial<CompanyDetails>
  after: Partial<CompanyDetails>
}
