import type { BankAccount, Company, CompanySnapshot } from "@/lib/types/company"

/** The logo printed until an admin uploads one. */
export const DEFAULT_LOGO_SRC = "/brand/mli-logo.png"

/** Everything the printed invoice shows about our company. */
export type InvoiceCompany = Omit<CompanySnapshot, "takenAt"> & { logoSrc: string }

const BLANK: Omit<CompanySnapshot, "takenAt"> = {
  name: "PT Mitra Laju Interocean",
  tagline: null,
  address: null,
  phone: null,
  email: null,
  website: null,
  npwp: null,
  bankAccounts: [],
  signatoryName: null,
  signatoryTitle: null,
  invoiceNote: null,
}

/**
 * The details to print: the copy kept on the invoice when it was issued, or
 * the current ones for new invoices and for invoices issued before copies were
 * kept. The logo is always the current one.
 */
export function invoiceCompany(current: Company | undefined, snapshot?: CompanySnapshot | null): InvoiceCompany {
  const logoSrc = current?.logoUrl ?? DEFAULT_LOGO_SRC
  if (snapshot) return { ...BLANK, ...snapshot, logoSrc }
  if (!current) return { ...BLANK, logoSrc }
  return {
    name: current.name,
    tagline: current.tagline,
    address: current.address,
    phone: current.phone,
    email: current.email,
    website: current.website,
    npwp: current.npwp,
    bankAccounts: printedAccounts(current.bankAccounts),
    signatoryName: current.signatoryName,
    signatoryTitle: current.signatoryTitle,
    invoiceNote: current.invoiceNote,
    logoSrc,
  }
}

/** The accounts an invoice lists, without the on/off flag (as the server keeps them on invoices). */
export function printedAccounts(accounts: BankAccount[]): InvoiceCompany["bankAccounts"] {
  return accounts
    .filter((account) => account.showOnInvoice)
    .map((account) => ({
      id: account.id,
      bankName: account.bankName,
      branch: account.branch,
      accountName: account.accountName,
      accountNumber: account.accountNumber,
      currency: account.currency,
    }))
}

/** True when an issued invoice's kept details differ from what a new invoice would get (the logo aside). */
export function snapshotIsOutdated(current: Company | undefined, snapshot: CompanySnapshot | null | undefined) {
  if (!current || !snapshot) return false
  const now = { ...invoiceCompany(current), logoSrc: "" }
  const then = { ...invoiceCompany(current, snapshot), logoSrc: "" }
  return JSON.stringify(now) !== JSON.stringify(then)
}
