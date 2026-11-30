import { describe, expect, test } from "bun:test"

import {
  missingItems,
  paymentDetailsChanged,
  toDetails,
  validateCompany,
  type CompanyForm,
  type FormAccount,
} from "./company-form-model"

const account: FormAccount = {
  id: "a1",
  bankName: "BCA",
  branch: "",
  accountName: "PT Mitra Laju Interocean",
  accountNumber: "123 456 7890",
  currency: "IDR",
  showOnInvoice: true,
}

const form: CompanyForm = {
  name: "PT Mitra Laju Interocean",
  tagline: "",
  address: "Jl. Example 1",
  phone: "",
  email: "",
  website: "",
  npwp: "01.234.567.8-901.000",
  bankAccounts: [account],
  signatoryName: "Budi",
  signatoryTitle: "Finance",
  invoiceNote: "",
}

describe("validateCompany", () => {
  test("a complete form has no errors", () => {
    expect(validateCompany(form)).toEqual({})
  })

  test("flags a short NPWP, a bad email and letters in an account number", () => {
    const errors = validateCompany({
      ...form,
      npwp: "1234",
      email: "finance@",
      bankAccounts: [{ ...account, accountNumber: "12AB" }],
    })
    expect(Object.keys(errors).sort()).toEqual(["bank.a1.accountNumber", "email", "npwp"])
  })
})

describe("missingItems", () => {
  test("names what invoices still need, with the field to jump to", () => {
    const empty = { ...form, address: " ", npwp: "", signatoryName: "", bankAccounts: [{ ...account, showOnInvoice: false }] }
    expect(missingItems(empty).map((item) => item.target)).toEqual(["address", "npwp", "bank-accounts", "signatoryName"])
    expect(missingItems(form)).toEqual([])
  })
})

describe("paymentDetailsChanged", () => {
  test("notices a new account number or hiding the account, not a typo fix elsewhere", () => {
    expect(paymentDetailsChanged(form, { ...form, bankAccounts: [{ ...account, accountNumber: "999 999" }] })).toBe(true)
    expect(paymentDetailsChanged(form, { ...form, bankAccounts: [{ ...account, showOnInvoice: false }] })).toBe(true)
    expect(paymentDetailsChanged(form, { ...form, address: "Jl. Other 2" })).toBe(false)
  })
})

describe("toDetails", () => {
  test("turns blanks into null and trims", () => {
    const details = toDetails({ ...form, tagline: "  ", bankAccounts: [{ ...account, bankName: " BCA " }] })
    expect(details.tagline).toBeNull()
    expect(details.bankAccounts[0].bankName).toBe("BCA")
    expect(details.bankAccounts[0].branch).toBeNull()
  })
})
