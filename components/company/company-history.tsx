"use client"

import { IconChevronDown, IconHistory } from "@tabler/icons-react"

import { Skeleton } from "@/components/ui/skeleton"
import { useCompanyHistory } from "@/hooks/use-company"
import type { BankAccount, CompanyChange, CompanyDetails } from "@/lib/types/company"

type Snapshot = Partial<CompanyDetails> & { logoKey?: string | null }

/** Same groups the server records the change under. */
const PARTS: Record<string, (keyof Snapshot)[]> = {
  "Company name": ["name"],
  Tagline: ["tagline"],
  Address: ["address"],
  Contact: ["phone", "email", "website"],
  NPWP: ["npwp"],
  Logo: ["logoKey"],
  "Bank accounts": ["bankAccounts"],
  Signature: ["signatoryName", "signatoryTitle"],
  "Invoice note": ["invoiceNote"],
}

const account = (a: BankAccount) =>
  `${a.bankName}${a.branch ? ` (${a.branch})` : ""} · ${a.accountNumber} · ${a.currency} · a/n ${a.accountName}${a.showOnInvoice ? "" : " · hidden"}`

function show(snapshot: Snapshot, part: string): string {
  const keys = PARTS[part] ?? []
  if (part === "Logo") return snapshot.logoKey ? "Uploaded logo" : "Standard logo"
  if (part === "Bank accounts") return (snapshot.bankAccounts ?? []).map(account).join("\n") || "None"
  return keys.map((key) => (snapshot[key] as string | null | undefined) || "").filter(Boolean).join(" · ") || "Empty"
}

const when = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })

function ChangeRow({ change }: { change: CompanyChange }) {
  const before = change.before as Snapshot
  const after = change.after as Snapshot
  return (
    <li>
      <details className="group rounded-xl px-3 py-2.5 open:bg-muted/50">
        <summary className="flex cursor-pointer list-none items-start gap-3 rounded-lg focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40">
          <div className="min-w-0 flex-1">
            <p className="text-sm text-foreground">
              <span className="font-medium">{change.changedBy.name}</span> changed {change.fields.join(", ").toLowerCase()}
            </p>
            <p className="text-xs text-muted-foreground">{when(change.changedAt)}</p>
          </div>
          <IconChevronDown className="mt-0.5 size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden />
        </summary>
        <dl className="mt-3 space-y-3 text-sm">
          {change.fields.map((part) => (
            <div key={part}>
              <dt className="text-xs font-medium tracking-wide text-muted-foreground uppercase">{part}</dt>
              <dd className="mt-1 grid gap-2 sm:grid-cols-2">
                <p className="rounded-lg bg-card px-3 py-2 whitespace-pre-line text-muted-foreground">
                  <span className="mb-0.5 block text-[11px] font-medium">Before</span>
                  {show(before, part)}
                </p>
                <p className="rounded-lg bg-card px-3 py-2 whitespace-pre-line text-foreground">
                  <span className="mb-0.5 block text-[11px] font-medium text-muted-foreground">After</span>
                  {show(after, part)}
                </p>
              </dd>
            </div>
          ))}
        </dl>
      </details>
    </li>
  )
}

/** Who changed what and when; bank details especially, so a swapped account is easy to spot. */
export function CompanyHistory() {
  const { data, isLoading, error } = useCompanyHistory()
  if (isLoading) return <Skeleton className="h-24 rounded-xl" />
  if (error) return <p className="text-sm text-destructive">Could not load the history: {error.message}</p>
  if (!data?.length) {
    return (
      <p className="flex items-center gap-2 text-sm text-muted-foreground">
        <IconHistory className="size-4" aria-hidden />
        No changes yet. Every save is listed here with who made it.
      </p>
    )
  }
  return <ul className="-mx-3 space-y-1">{data.map((change) => <ChangeRow key={change.id} change={change} />)}</ul>
}
