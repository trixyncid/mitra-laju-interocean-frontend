"use client"

import { useEffect, useState, type ReactNode } from "react"
import {
  IconAddressBook,
  IconBuilding,
  IconBuildingBank,
  IconCircleCheck,
  IconAlertTriangle,
  IconHistory,
  IconLock,
  IconNote,
  IconPhoto,
  IconSignature,
} from "@tabler/icons-react"
import { toast } from "sonner"

import { BankAccountsEditor } from "@/components/company/bank-accounts-editor"
import { CompanyHistory } from "@/components/company/company-history"
import { CompanyPreview } from "@/components/company/company-preview"
import { useCanEditCompany } from "@/components/company/company-readiness"
import { LogoField } from "@/components/company/logo-field"
import {
  invoiceAccounts,
  missingItems,
  paymentDetailsChanged,
  toDetails,
  toForm,
  validateCompany,
  type CompanyErrors,
  type CompanyForm,
} from "@/components/company/company-form-model"
import ErrorPage from "@/components/error-page"
import { DashboardPage, DashboardPageHeader } from "@/components/layout/dashboard-page"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Skeleton } from "@/components/ui/skeleton"
import { TextField } from "@/components/ui/text-field"
import { useCompany, useUpdateCompany } from "@/hooks/use-company"
import type { Company } from "@/lib/types/company"
import { cn, localDate } from "@/lib/utils"

/** The element to focus for an error or a missing item. */
const fieldId = (key: string) => (key.startsWith("bank.") ? `bank-${key.split(".")[1]}-${key.split(".")[2]}` : `company-${key}`)

function focusField(key: string) {
  const element = document.getElementById(fieldId(key))
  if (!element) return
  element.scrollIntoView({ behavior: "smooth", block: "center" })
  element.focus({ preventScroll: true })
}

function Section({
  id,
  icon: Icon,
  title,
  description,
  children,
}: {
  id: string
  icon: typeof IconBuilding
  title: string
  description: string
  children: ReactNode
}) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="surface scroll-mt-28 rounded-3xl p-5 sm:p-6">
      <div className="mb-5 flex items-start gap-3">
        <span className="surface-inset flex size-10 shrink-0 items-center justify-center rounded-xl text-primary">
          <Icon className="size-5" aria-hidden />
        </span>
        <div>
          <h2 id={`${id}-title`} className="font-semibold text-foreground">
            {title}
          </h2>
          <p className="text-sm text-muted-foreground">{description}</p>
        </div>
      </div>
      {children}
    </section>
  )
}

function Readiness({ form }: { form: CompanyForm }) {
  const missing = missingItems(form)
  if (!missing.length) {
    return (
      <div role="status" className="flex items-center gap-2.5 rounded-2xl bg-[var(--mli-success-container)] px-4 py-3 text-sm text-[var(--mli-on-success-container)]">
        <IconCircleCheck className="size-5 shrink-0" aria-hidden />
        <span>
          <span className="font-medium">Ready for invoices.</span> Every new invoice prints these details.
        </span>
      </div>
    )
  }
  return (
    <div role="status" className="rounded-2xl bg-[var(--mli-warning-container)] px-4 py-3 text-sm text-[var(--mli-on-warning-container)]">
      <p className="flex items-center gap-2.5 font-medium">
        <IconAlertTriangle className="size-5 shrink-0" aria-hidden />
        Before invoices go to customers, add:
      </p>
      <div className="mt-2 flex flex-wrap gap-2 pl-7">
        {missing.map((item) => (
          <button
            key={item.target}
            type="button"
            onClick={() =>
              item.target === "bank-accounts"
                ? document.getElementById("company-bank-accounts")?.scrollIntoView({ behavior: "smooth", block: "start" })
                : focusField(item.target)
            }
            className="cursor-pointer rounded-full bg-card/80 px-3 py-1 font-medium underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40"
          >
            {item.label}
          </button>
        ))}
      </div>
    </div>
  )
}

function ConfirmPaymentDetails({
  open,
  form,
  pending,
  onCancel,
  onConfirm,
}: {
  open: boolean
  form: CompanyForm
  pending: boolean
  onCancel: () => void
  onConfirm: () => void
}) {
  const accounts = invoiceAccounts(form)
  return (
    <Dialog open={open} onOpenChange={(next) => !next && !pending && onCancel()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Check where customers will pay</DialogTitle>
          <DialogDescription>
            {accounts.length
              ? "Every new invoice will ask customers to pay into the account below. Check each digit against the bank's documents."
              : "New invoices will not show any bank account, so customers won't know where to pay."}{" "}
            Invoices already issued keep the accounts they were printed with.
          </DialogDescription>
        </DialogHeader>
        {accounts.length ? (
          <ul className="space-y-2">
            {accounts.map((account, index) => (
              <li key={index} className="rounded-xl border border-border bg-muted/40 px-4 py-3">
                <p className="text-sm text-muted-foreground">
                  {account.bankName}
                  {account.branch ? ` · ${account.branch}` : ""} · {account.currency}
                </p>
                <p className="mt-0.5 font-mono text-lg font-semibold tracking-wide text-foreground tabular-nums">
                  {account.accountNumber}
                </p>
                <p className="text-sm text-foreground">a/n {account.accountName}</p>
              </li>
            ))}
          </ul>
        ) : null}
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline" disabled={pending}>
              Go back
            </Button>
          </DialogClose>
          <Button disabled={pending} onClick={onConfirm}>
            {pending ? "Saving…" : "Yes, save"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function CompanyEditor({ company, canEdit }: { company: Company; canEdit: boolean }) {
  const update = useUpdateCompany()
  const [baseline, setBaseline] = useState(() => toForm(company))
  const [form, setForm] = useState(baseline)
  const [showErrors, setShowErrors] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const dirty = JSON.stringify(form) !== JSON.stringify(baseline)
  const errors: CompanyErrors = showErrors ? validateCompany(form) : {}

  // Closing the tab or reloading with unsaved changes asks first.
  useEffect(() => {
    if (!dirty) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener("beforeunload", warn)
    return () => window.removeEventListener("beforeunload", warn)
  }, [dirty])

  const set = <K extends keyof CompanyForm>(key: K, value: CompanyForm[K]) => setForm((current) => ({ ...current, [key]: value }))
  const text = (key: Exclude<keyof CompanyForm, "bankAccounts">) => ({
    id: `company-${key}`,
    value: form[key],
    onChange: (event: { target: { value: string } }) => set(key, event.target.value),
    error: errors[key],
    disabled: !canEdit,
  })

  const save = () =>
    update.mutate(toDetails(form), {
      onSuccess: (saved) => {
        const next = toForm(saved)
        setBaseline(next)
        setForm(next)
        setShowErrors(false)
        setConfirming(false)
      },
    })

  const attemptSave = () => {
    const found = validateCompany(form)
    if (Object.keys(found).length) {
      setShowErrors(true)
      toast.error("Some details need fixing. They're highlighted below.")
      focusField(Object.keys(found)[0])
      return
    }
    // Where customers pay is the detail a fraudster would change, so it is shown back before saving.
    if (paymentDetailsChanged(baseline, form)) setConfirming(true)
    else save()
  }

  return (
    <>
      <div className={cn("grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.85fr)]", dirty && "pb-24")}>
        <form
          className="min-w-0 space-y-5"
          onSubmit={(event) => {
            event.preventDefault()
            attemptSave()
          }}
          noValidate
        >
          {canEdit ? (
            <Readiness form={form} />
          ) : (
            <div className="flex items-center gap-2.5 rounded-2xl bg-muted px-4 py-3 text-sm text-muted-foreground">
              <IconLock className="size-5 shrink-0" aria-hidden />
              Only admins can change these details. If something is wrong, ask an admin.
            </div>
          )}

          <Section id="company-profile" icon={IconBuilding} title="Company" description="The name at the top of every invoice.">
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField label="Company name" required containerClassName="sm:col-span-2" {...text("name")} />
              <TextField label="Tagline" placeholder="e.g. Freight Forwarding & Logistics" {...text("tagline")} />
              <TextField
                label="NPWP"
                placeholder="01.234.567.8-901.000"
                description="15 or 16 digits, as on the tax card."
                inputMode="numeric"
                className="font-mono tabular-nums"
                {...text("npwp")}
              />
            </div>
          </Section>

          <Section
            id="company-contact"
            icon={IconAddressBook}
            title="Address and contact"
            description="Printed under the company name, so customers know who billed them."
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField
                label="Address"
                multiline
                placeholder={"Street and number\nCity, Province, Postal code"}
                description="Line breaks print as typed."
                containerClassName="sm:col-span-2"
                {...text("address")}
              />
              <TextField label="Phone" type="tel" placeholder="+62 61 1234 5678" {...text("phone")} />
              <TextField label="Email" type="email" placeholder="finance@company.co.id" {...text("email")} />
              <TextField label="Website" placeholder="www.company.co.id" containerClassName="sm:col-span-2" {...text("website")} />
            </div>
          </Section>

          <Section id="company-logo" icon={IconPhoto} title="Logo" description="At the top left of every invoice.">
            <LogoField logoUrl={company.logoUrl} disabled={!canEdit} />
          </Section>

          <Section
            id="company-bank-accounts"
            icon={IconBuildingBank}
            title="Bank accounts"
            description="Where customers pay. Every account shown on invoices is printed under “Payment to”."
          >
            <BankAccountsEditor
              accounts={form.bankAccounts}
              onChange={(accounts) => set("bankAccounts", accounts)}
              errors={errors}
              companyName={form.name}
              disabled={!canEdit}
            />
          </Section>

          <Section id="company-signature" icon={IconSignature} title="Signature" description="The name and title under the signature line.">
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField label="Signatory name" placeholder="e.g. Budi Santoso" {...text("signatoryName")} />
              <TextField label="Title" placeholder="e.g. Finance Manager" {...text("signatoryTitle")} />
            </div>
          </Section>

          <Section
            id="company-note"
            icon={IconNote}
            title="Invoice note"
            description="Optional. Printed at the bottom of every invoice, e.g. payment terms."
          >
            <TextField
              label="Note"
              multiline
              placeholder="Payment within 14 days of the invoice date. Please quote the invoice number in your transfer."
              {...text("invoiceNote")}
            />
          </Section>

          {canEdit ? (
            <Section id="company-history" icon={IconHistory} title="Change history" description="Who changed what, and when. Open a change to see before and after.">
              <CompanyHistory />
            </Section>
          ) : null}
        </form>

        <aside aria-label="Invoice preview" className="min-w-0 space-y-3 lg:sticky lg:top-24">
          <div>
            <h2 className="font-semibold text-foreground">Invoice preview</h2>
            <p className="text-sm text-muted-foreground">Your details as typed, on a sample invoice. Updates as you type.</p>
          </div>
          <div className="rounded-2xl bg-muted/60 p-3 sm:p-4">
            <CompanyPreview form={form} logoUrl={company.logoUrl} />
          </div>
        </aside>
      </div>

      {canEdit && dirty ? (
        <div className="fixed inset-x-0 bottom-0 z-40 px-4 pb-4 sm:px-6 lg:px-8 print:hidden">
          <div
            role="region"
            aria-label="Unsaved changes"
            className="mx-auto flex max-w-[var(--mli-container-max)] flex-wrap items-center gap-3 rounded-2xl border border-border bg-card px-4 py-3 shadow-[0_16px_40px_rgba(var(--mli-ink-rgb),0.18)]"
          >
            <p className="mr-auto text-sm text-foreground">
              <span className="font-medium">Unsaved changes.</span>{" "}
              <span className="text-muted-foreground">New invoices use these details once you save.</span>
            </p>
            <Button
              type="button"
              variant="outline"
              disabled={update.isPending}
              onClick={() => {
                setForm(baseline)
                setShowErrors(false)
              }}
            >
              Discard
            </Button>
            <Button type="button" disabled={update.isPending} onClick={attemptSave}>
              {update.isPending ? "Saving…" : "Save changes"}
            </Button>
          </div>
        </div>
      ) : null}

      <ConfirmPaymentDetails
        open={confirming}
        form={form}
        pending={update.isPending}
        onCancel={() => setConfirming(false)}
        onConfirm={save}
      />
    </>
  )
}

export default function CompanyPage() {
  const { data: company, isLoading, error } = useCompany()
  const canEdit = useCanEditCompany()

  if (error) return <ErrorPage message={error.message} />

  return (
    <DashboardPage atmosphere>
      <DashboardPageHeader
        title="Company details"
        description="What every customer invoice shows about us: name, address, NPWP, logo, bank accounts and signature. Changes apply to new invoices; invoices already issued keep the details they were printed with."
      />
      {company?.updatedBy ? (
        <p className="-mt-2 mb-5 text-xs text-muted-foreground">
          Last changed {localDate(company.updatedAt)} by {company.updatedBy.name}
        </p>
      ) : null}
      {isLoading || !company ? (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.85fr)]">
          <div className="space-y-5">
            <Skeleton className="h-14 rounded-2xl" />
            <Skeleton className="h-56 rounded-3xl" />
            <Skeleton className="h-72 rounded-3xl" />
          </div>
          <Skeleton className="hidden h-[640px] rounded-2xl lg:block" />
        </div>
      ) : (
        <CompanyEditor company={company} canEdit={canEdit} />
      )}
    </DashboardPage>
  )
}
