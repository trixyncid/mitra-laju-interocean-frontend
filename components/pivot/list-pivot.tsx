"use client"

import { useRouter, useSearchParams } from "next/navigation"
import { useMemo, type ComponentProps } from "react"

import { PivotView } from "@/components/pivot/pivot-view"
import { Button } from "@/components/ui/button"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useAllRows } from "@/hooks/use-all-rows"
import type { PivotField } from "@/lib/pivot"

export type ListMode = "table" | "pivot"

/**
 * Table ↔ Pivot for a list page, kept in the URL (`?mode=pivot`) so a pivot is
 * linkable and Back returns to the table.
 *
 * Wiring a list page:
 *   const [mode, setMode] = useListMode()
 *   <ListModeTabs mode={mode} onChange={setMode} label="Customers view" />
 *   {mode === "pivot" ? (
 *     <ListPivot noun="customers" queryKey={[...keys.lists(), "pivot", filters]}
 *       fetchPage={(page, pageSize) => customersService.getAll({ ...filters, page, pageSize })}
 *       activeFilters={count} fields={CUSTOMER_PIVOT_FIELDS} storageKey="customers"
 *       presets={CUSTOMER_PIVOT_PRESETS} getRowLabel={(r) => r.customerName}
 *       onOpenRecord={(r) => hub.openView("customer", r.id)} />
 *   ) : <table…/>}
 * Disable the table's own query while in pivot mode.
 */
export function useListMode(): [ListMode, (mode: ListMode) => void] {
  const router = useRouter()
  const searchParams = useSearchParams()
  const mode: ListMode = searchParams.get("mode") === "pivot" ? "pivot" : "table"
  const setMode = (next: ListMode) => {
    const query = new URLSearchParams(searchParams.toString())
    if (next === "pivot") query.set("mode", "pivot")
    else query.delete("mode")
    const qs = query.toString()
    router.replace(qs ? `?${qs}` : "?", { scroll: false })
  }
  return [mode, setMode]
}

export function ListModeTabs({
  mode,
  onChange,
  label,
  className = "mb-4",
}: {
  mode: ListMode
  onChange: (mode: ListMode) => void
  label: string
  className?: string
}) {
  return (
    <Tabs value={mode} onValueChange={(value) => onChange(value as ListMode)} className={className}>
      <TabsList aria-label={label}>
        <TabsTrigger value="table">Table</TabsTrigger>
        <TabsTrigger value="pivot">Pivot</TabsTrigger>
      </TabsList>
    </Tabs>
  )
}

type PivotPassThrough<T> = Omit<
  ComponentProps<typeof PivotView<T>>,
  "rows" | "loading" | "progress" | "loadedRows" | "total" | "capped" | "fields"
>

/** Loads every row matching the list's filters and shows them in a pivot. */
export function ListPivot<T>({
  noun,
  queryKey,
  fetchPage,
  enabled = true,
  activeFilters = 0,
  fields,
  ...pivot
}: PivotPassThrough<T> & {
  /** Plural, lower-case record name for messages, e.g. "shipments". */
  noun: string
  queryKey: readonly unknown[]
  fetchPage: Parameters<typeof useAllRows<T>>[0]["fetchPage"]
  enabled?: boolean
  /** How many search/column filters the table has on, to explain what the pivot covers. */
  activeFilters?: number
  /** Static fields, or built from the loaded rows (e.g. one field per service). */
  fields: PivotField<T>[] | ((rows: T[]) => PivotField<T>[])
}) {
  const all = useAllRows<T>({ queryKey, fetchPage, enabled })
  const resolved = useMemo(() => (typeof fields === "function" ? fields(all.rows) : fields), [fields, all.rows])

  return (
    <>
      <p className="mb-4 text-sm text-muted-foreground">
        {activeFilters
          ? `Uses the table's search and column filters (${activeFilters} active). Switch to Table to change them.`
          : `Uses every one of your ${noun}. Filter in Table view to narrow it, or use Filters below.`}
      </p>
      {all.error ? (
        <p role="alert" className="text-sm text-destructive">
          Could not load {noun}: {all.error.message}{" "}
          <Button variant="link" className="h-auto p-0" onClick={() => all.refetch()}>
            Try again
          </Button>
        </p>
      ) : (
        <PivotView<T>
          {...pivot}
          fields={resolved}
          rows={all.rows}
          loading={all.isLoading}
          progress={all.progress}
          loadedRows={all.loadedRows}
          total={all.total}
          capped={all.capped}
        />
      )}
    </>
  )
}
