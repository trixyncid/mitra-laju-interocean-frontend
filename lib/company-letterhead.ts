/**
 * The company details printed at the top and bottom of documents.
 *
 * The logo lives in `public/brand/mli-logo.png`. Replace the placeholder
 * address, contact and bank lines below with the official details.
 */
export const COMPANY_LETTERHEAD = {
  name: "PT Mitra Laju Interocean",
  tagline: "Freight Forwarding & Logistics",
  /** Public path of the logo image; null shows the placeholder box. */
  logoSrc: "/brand/mli-logo.png" as string | null,
  addressLines: ["[Office address line 1]", "[City, Province, Postal code], Indonesia"],
  contactLine: "Tel. [phone] · [email] · [website]",
  npwp: "[Company NPWP]",
  bank: {
    name: "[Bank name]",
    accountName: "PT Mitra Laju Interocean",
    accountNumber: "[Account number]",
  },
  /** Name and title under the signature line. */
  signatory: { name: "[Authorized signatory]", title: "Finance" },
}
