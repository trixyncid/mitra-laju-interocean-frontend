"use client"

import { todayDateOnly } from "@/components/customer-invoices/invoice-format"
import { DatePicker } from "@/components/ui/date-picker"
import { cn } from "@/lib/utils"

/** Payment state as a two-option switch so the current state is always visible. */
export function PaymentSwitch({
  paid,
  disabled,
  onChange,
}: {
  paid: boolean
  disabled?: boolean
  onChange: (paid: boolean) => void
}) {
  const options = [
    { value: false, label: "Unpaid" },
    { value: true, label: "Paid" },
  ]
  return (
    <div role="radiogroup" aria-label="Payment status" className="flex h-9 w-fit items-center rounded-full bg-muted p-0.5">
      {options.map((option) => {
        const active = option.value === paid
        return (
          <button
            key={option.label}
            type="button"
            role="radio"
            aria-checked={active}
            disabled={disabled}
            onClick={() => !active && onChange(option.value)}
            className={cn(
              "flex h-full cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-[13px] font-medium transition-colors disabled:cursor-wait",
              active
                ? option.value
                  ? "bg-[var(--mli-success-container)] text-[var(--mli-on-success-container)] shadow-sm"
                  : "bg-card text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <span
              className={cn(
                "size-2 rounded-full",
                option.value ? "bg-[var(--mli-positive)]" : "bg-[var(--mli-on-backup-container)]"
              )}
            />
            {option.label}
          </button>
        )
      })}
    </div>
  )
}

/**
 * The one payment control for invoice forms: Paid / Unpaid, and the payment date only when Paid.
 * The date stays in the form while Unpaid is picked, so toggling back does not lose it; callers
 * send it only when paid.
 */
export function PaymentStatusField({
  id,
  paid,
  paymentDate,
  onChange,
}: {
  id: string
  paid: boolean
  paymentDate: string
  onChange: (next: { paid: boolean; paymentDate: string }) => void
}) {
  return (
    <fieldset className="space-y-3">
      <legend className="mb-2 text-sm font-medium text-foreground">Payment</legend>
      <PaymentSwitch
        paid={paid}
        onChange={(nextPaid) => onChange({ paid: nextPaid, paymentDate: nextPaid ? paymentDate || todayDateOnly() : paymentDate })}
      />
      {paid ? (
        <DatePicker
          id={id}
          label="Payment date"
          required
          value={paymentDate}
          onValueChange={(value) => onChange({ paid, paymentDate: value })}
          outputFormat="date-only"
        />
      ) : null}
    </fieldset>
  )
}
