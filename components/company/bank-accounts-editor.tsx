"use client"

import { useState } from "react"
import { IconBuildingBank, IconPlus, IconTrash } from "@tabler/icons-react"

import { newAccount, type CompanyErrors, type FormAccount } from "@/components/company/company-form-model"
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { TextField } from "@/components/ui/text-field"
import { ACCOUNT_CURRENCIES, MAX_BANK_ACCOUNTS, type AccountCurrency } from "@/lib/types/company"
import { cn } from "@/lib/utils"

const CURRENCY_LABEL: Record<AccountCurrency, string> = { IDR: "IDR · Rupiah", USD: "USD · US dollar" }

/**
 * The accounts customers pay into. Each can be hidden from invoices without
 * deleting it (e.g. a USD account only used for some customers).
 */
export function BankAccountsEditor({
  accounts,
  onChange,
  errors,
  companyName,
  disabled,
}: {
  accounts: FormAccount[]
  onChange: (accounts: FormAccount[]) => void
  errors: CompanyErrors
  companyName: string
  disabled: boolean
}) {
  const [removing, setRemoving] = useState<FormAccount | null>(null)
  const update = (id: string, patch: Partial<FormAccount>) =>
    onChange(accounts.map((account) => (account.id === id ? { ...account, ...patch } : account)))
  const add = () => {
    // A second account is usually the other currency.
    const used = new Set(accounts.map((account) => account.currency))
    const currency = ACCOUNT_CURRENCIES.find((code) => !used.has(code)) ?? "IDR"
    const created = newAccount(companyName, currency)
    onChange([...accounts, created])
    requestAnimationFrame(() => document.getElementById(`bank-${created.id}-bankName`)?.focus())
  }
  const full = accounts.length >= MAX_BANK_ACCOUNTS
  const describe = (account: FormAccount) =>
    [account.bankName.trim() || "This account", account.accountNumber.trim()].filter(Boolean).join(" · ")

  return (
    <div className="space-y-3">
      {accounts.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border px-6 py-8 text-center">
          <span className="flex size-11 items-center justify-center rounded-2xl bg-secondary text-primary">
            <IconBuildingBank className="size-5" aria-hidden />
          </span>
          <div>
            <p className="text-sm font-medium text-foreground">No bank account yet</p>
            <p className="mt-1 text-sm text-muted-foreground">Without one, invoices don&apos;t tell customers where to pay.</p>
          </div>
          {disabled ? null : (
            <Button type="button" onClick={add}>
              <IconPlus />
              Add bank account
            </Button>
          )}
        </div>
      ) : (
        <ul className="space-y-3">
          {accounts.map((account, index) => {
            const field = (name: keyof FormAccount) => ({
              id: `bank-${account.id}-${name}`,
              error: errors[`bank.${account.id}.${name}`],
            })
            return (
              <li
                key={account.id}
                className={cn(
                  "rounded-2xl border p-4 transition-colors",
                  account.showOnInvoice ? "border-border bg-card" : "border-dashed border-border bg-muted/40"
                )}
              >
                <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-2">
                  <p className="text-sm font-medium text-foreground">Account {index + 1}</p>
                  {account.showOnInvoice ? null : (
                    <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs text-muted-foreground">Hidden from invoices</span>
                  )}
                  <label className="ml-auto flex cursor-pointer items-center gap-2 text-sm text-muted-foreground">
                    Show on invoices
                    <Switch
                      checked={account.showOnInvoice}
                      onCheckedChange={(checked) => update(account.id, { showOnInvoice: checked })}
                      disabled={disabled}
                      aria-label={`Show account ${index + 1} on invoices`}
                    />
                  </label>
                  {disabled ? null : (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      title="Remove account"
                      aria-label={`Remove account ${index + 1}`}
                      onClick={() => setRemoving(account)}
                    >
                      <IconTrash className="text-[var(--mli-on-error-container)]" />
                    </Button>
                  )}
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <TextField
                    label="Bank"
                    required
                    placeholder="e.g. BCA, Mandiri"
                    value={account.bankName}
                    onChange={(event) => update(account.id, { bankName: event.target.value })}
                    disabled={disabled}
                    {...field("bankName")}
                  />
                  <TextField
                    label="Branch"
                    placeholder="Optional, e.g. KCU Medan"
                    value={account.branch}
                    onChange={(event) => update(account.id, { branch: event.target.value })}
                    disabled={disabled}
                    {...field("branch")}
                  />
                  <TextField
                    label="Account holder"
                    required
                    description="Exactly as the bank has it."
                    value={account.accountName}
                    onChange={(event) => update(account.id, { accountName: event.target.value })}
                    disabled={disabled}
                    {...field("accountName")}
                  />
                  <TextField
                    label="Account number"
                    required
                    inputMode="numeric"
                    autoComplete="off"
                    placeholder="e.g. 123 456 7890"
                    value={account.accountNumber}
                    onChange={(event) => update(account.id, { accountNumber: event.target.value })}
                    disabled={disabled}
                    className="font-mono tabular-nums"
                    {...field("accountNumber")}
                  />
                  <div className="space-y-2 sm:col-span-2">
                    <label htmlFor={`bank-${account.id}-currency`} className="text-sm font-medium text-foreground">
                      Currency
                    </label>
                    <Select
                      value={account.currency}
                      onValueChange={(value) => update(account.id, { currency: value as AccountCurrency })}
                      disabled={disabled}
                    >
                      <SelectTrigger id={`bank-${account.id}-currency`} className="w-full sm:w-64">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {ACCOUNT_CURRENCIES.map((code) => (
                          <SelectItem key={code} value={code}>
                            {CURRENCY_LABEL[code]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </li>
            )
          })}
        </ul>
      )}

      {accounts.length > 0 && !disabled ? (
        <div className="flex flex-wrap items-center gap-3">
          <Button type="button" variant="outline" onClick={add} disabled={full}>
            <IconPlus />
            Add bank account
          </Button>
          {full ? <p className="text-xs text-muted-foreground">Up to {MAX_BANK_ACCOUNTS} accounts.</p> : null}
        </div>
      ) : null}

      <Dialog open={Boolean(removing)} onOpenChange={(open) => !open && setRemoving(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Remove this bank account?</DialogTitle>
            <DialogDescription>
              {removing ? describe(removing) : ""} will no longer appear on new invoices. Invoices already issued keep it.
              To stop using it for a while, turn off “Show on invoices” instead. Nothing changes until you save.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline">Cancel</Button>
            </DialogClose>
            <Button
              variant="destructive"
              onClick={() => {
                if (removing) onChange(accounts.filter((account) => account.id !== removing.id))
                setRemoving(null)
              }}
            >
              Remove
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
