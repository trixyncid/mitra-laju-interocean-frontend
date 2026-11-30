import type { AccountCurrency, BankAccount, Company, CompanyDetails } from "@/lib/types/company"

/** The form keeps every text as a string ("" = empty); the API wants null for empty. */
export type FormAccount = Omit<BankAccount, "branch"> & { branch: string }
export type CompanyForm = {
  name: string
  tagline: string
  address: string
  phone: string
  email: string
  website: string
  npwp: string
  bankAccounts: FormAccount[]
  signatoryName: string
  signatoryTitle: string
  invoiceNote: string
}

/** Field id → message. Bank fields are keyed `bank.<accountId>.<field>`. */
export type CompanyErrors = Record<string, string>

export function toForm(company: Company): CompanyForm {
  return {
    name: company.name,
    tagline: company.tagline ?? "",
    address: company.address ?? "",
    phone: company.phone ?? "",
    email: company.email ?? "",
    website: company.website ?? "",
    npwp: company.npwp ?? "",
    bankAccounts: company.bankAccounts.map((account) => ({ ...account, branch: account.branch ?? "" })),
    signatoryName: company.signatoryName ?? "",
    signatoryTitle: company.signatoryTitle ?? "",
    invoiceNote: company.invoiceNote ?? "",
  }
}

const orNull = (value: string) => value.trim() || null

export function toDetails(form: CompanyForm): CompanyDetails {
  return {
    name: form.name.trim(),
    tagline: orNull(form.tagline),
    address: orNull(form.address),
    phone: orNull(form.phone),
    email: orNull(form.email),
    website: orNull(form.website),
    npwp: orNull(form.npwp),
    bankAccounts: form.bankAccounts.map((account) => ({
      ...account,
      bankName: account.bankName.trim(),
      branch: orNull(account.branch),
      accountName: account.accountName.trim(),
      accountNumber: account.accountNumber.trim(),
    })),
    signatoryName: orNull(form.signatoryName),
    signatoryTitle: orNull(form.signatoryTitle),
    invoiceNote: orNull(form.invoiceNote),
  }
}

export function newAccount(companyName: string, currency: AccountCurrency = "IDR"): FormAccount {
  return {
    id: crypto.randomUUID(),
    bankName: "",
    branch: "",
    accountName: companyName,
    accountNumber: "",
    currency,
    showOnInvoice: true,
  }
}

const digits = (value: string) => value.replace(/\D/g, "").length

/** The same rules the server applies, so mistakes show up before saving. */
export function validateCompany(form: CompanyForm): CompanyErrors {
  const errors: CompanyErrors = {}
  if (!form.name.trim()) errors.name = "Enter the company name."
  const npwp = form.npwp.trim()
  if (npwp && (!/^[0-9 .-]+$/.test(npwp) || ![15, 16].includes(digits(npwp)))) {
    errors.npwp = "NPWP has 15 or 16 digits, e.g. 01.234.567.8-901.000."
  }
  const email = form.email.trim()
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = "Enter a valid email address."
  for (const account of form.bankAccounts) {
    const key = (field: string) => `bank.${account.id}.${field}`
    if (!account.bankName.trim()) errors[key("bankName")] = "Enter the bank name."
    if (!account.accountName.trim()) errors[key("accountName")] = "Enter the account holder's name."
    const number = account.accountNumber.trim()
    if (!number) errors[key("accountNumber")] = "Enter the account number."
    else if (!/^[0-9][0-9 .-]*$/.test(number)) errors[key("accountNumber")] = "Use digits only. Spaces, dots and dashes are fine."
    else if (digits(number) < 5 || digits(number) > 34) errors[key("accountNumber")] = "An account number has 5 to 34 digits."
  }
  return errors
}

/** What an invoice still needs, from what is typed now; each item knows which field to jump to. */
export function missingItems(form: CompanyForm): { label: string; target: string }[] {
  return [
    !form.address.trim() && { label: "Address", target: "address" },
    !form.npwp.trim() && { label: "NPWP", target: "npwp" },
    !form.bankAccounts.some((account) => account.showOnInvoice) && { label: "Bank account", target: "bank-accounts" },
    !form.signatoryName.trim() && { label: "Signatory name", target: "signatoryName" },
  ].filter((item): item is { label: string; target: string } => Boolean(item))
}

/** The accounts customers will be told to pay into. */
export function invoiceAccounts(form: CompanyForm) {
  return form.bankAccounts
    .filter((account) => account.showOnInvoice)
    .map(({ bankName, branch, accountName, accountNumber, currency }) => ({
      bankName: bankName.trim(),
      branch: branch.trim(),
      accountName: accountName.trim(),
      accountNumber: accountNumber.trim(),
      currency,
    }))
}

/** True when saving would change where customers are told to pay. */
export function paymentDetailsChanged(before: CompanyForm, after: CompanyForm) {
  return JSON.stringify(invoiceAccounts(before)) !== JSON.stringify(invoiceAccounts(after))
}
