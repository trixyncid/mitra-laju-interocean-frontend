"use client"

import { useMemo, useState } from "react"
import {
  IconArrowDown,
  IconArrowUp,
  IconCalendar,
  IconFilter,
  IconHash,
  IconPlus,
  IconSearch,
  IconTag,
  IconX,
} from "@tabler/icons-react"

import { ColumnFilterMenu } from "@/components/column-filter/column-filter-menu"
import { BLANK, type FacetValue } from "@/components/column-filter/types"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  AGG_LABELS,
  GRAIN_LABELS,
  PIVOT_BLANK,
  fieldFacets,
  type DateGrain,
  type PivotAgg,
  type PivotConfig,
  type PivotField,
} from "@/lib/pivot"
import { cn } from "@/lib/utils"

export type PivotZone = "filters" | "columns" | "rows" | "values"

const ZONES: { zone: PivotZone; label: string }[] = [
  { zone: "filters", label: "Filters" },
  { zone: "columns", label: "Columns" },
  { zone: "rows", label: "Rows" },
  { zone: "values", label: "Values" },
]

const MEASURE_AGGS: PivotAgg[] = ["sum", "count", "avg", "min", "max"]
const DIMENSION_AGGS: PivotAgg[] = ["count", "distinct"]

/** Fields listed in the Filters zone: the ones added there plus any with a filter set. */
export function filterFieldKeys(config: PivotConfig) {
  return [...new Set([...(config.filterFields ?? []), ...Object.keys(config.filters)])]
}

/** Puts a field in a zone. Rows and columns share dimensions, so moving to one leaves the other. */
export function addToZone<T>(config: PivotConfig, field: PivotField<T>, zone: PivotZone): PivotConfig {
  const key = field.key
  switch (zone) {
    case "rows":
    case "columns": {
      const other = zone === "rows" ? "columns" : "rows"
      if (config[zone].includes(key)) return config
      const target = zone === "columns" ? [...config.columns, key].slice(-2) : [...config.rows, key]
      return { ...config, [zone]: target, [other]: config[other].filter((k) => k !== key) }
    }
    case "values":
      return { ...config, values: [...config.values, { field: key, agg: field.kind === "measure" ? "sum" : "count" }] }
    case "filters":
      return { ...config, filterFields: [...new Set([...(config.filterFields ?? []), key])] }
  }
}

function move<X>(list: X[], index: number, delta: number) {
  const next = [...list]
  const target = index + delta
  if (target < 0 || target >= next.length) return list
  ;[next[index], next[target]] = [next[target], next[index]]
  return next
}

function KindIcon({ kind }: { kind: PivotField<unknown>["kind"] }) {
  const Icon = kind === "date" ? IconCalendar : kind === "measure" ? IconHash : IconTag
  return <Icon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
}

export function PivotFieldPanel<T>({
  fields,
  rows,
  config,
  onChange,
}: {
  fields: PivotField<T>[]
  rows: T[]
  config: PivotConfig
  onChange: (next: PivotConfig) => void
}) {
  const [search, setSearch] = useState("")
  const byKey = useMemo(() => new Map(fields.map((f) => [f.key, f])), [fields])
  const query = search.trim().toLowerCase()
  const listed = query ? fields.filter((f) => f.label.toLowerCase().includes(query)) : fields
  const used = new Set([...config.rows, ...config.columns, ...config.values.map((v) => v.field), ...filterFieldKeys(config)])

  const zoneItems: Record<PivotZone, string[]> = {
    filters: filterFieldKeys(config),
    columns: config.columns,
    rows: config.rows,
    values: config.values.map((v) => v.field),
  }

  const remove = (zone: PivotZone, index: number) => {
    if (zone === "values") return onChange({ ...config, values: config.values.filter((_, i) => i !== index) })
    if (zone === "filters") {
      const key = zoneItems.filters[index]
      const filters = { ...config.filters }
      delete filters[key]
      return onChange({ ...config, filters, filterFields: (config.filterFields ?? []).filter((k) => k !== key) })
    }
    onChange({ ...config, [zone]: config[zone].filter((_, i) => i !== index) })
  }

  const reorder = (zone: PivotZone, index: number, delta: number) => {
    if (zone === "values") return onChange({ ...config, values: move(config.values, index, delta) })
    if (zone === "filters") return onChange({ ...config, filterFields: move(zoneItems.filters, index, delta) })
    onChange({ ...config, [zone]: move(config[zone], index, delta) })
  }

  return (
    <div className="flex flex-col gap-4">
      <section aria-label="Fields" className="flex flex-col gap-2">
        <label className="relative block">
          <span className="sr-only">Search fields</span>
          <IconSearch aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search fields"
            className="h-9 w-full rounded-full border border-border bg-card pr-3 pl-9 text-sm outline-none placeholder:text-muted-foreground focus:border-input focus:ring-[3px] focus:ring-ring/40"
          />
        </label>
        <ul className="max-h-60 overflow-y-auto rounded-lg border border-border bg-card p-1">
          {listed.map((field) => {
            const defaultZone: PivotZone = field.kind === "measure" ? "values" : "rows"
            return (
              <li key={field.key} className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => onChange(addToZone(config, field, defaultZone))}
                  title={`Add to ${defaultZone}`}
                  className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm hover:bg-muted focus-visible:bg-muted focus-visible:outline-none"
                >
                  <KindIcon kind={field.kind} />
                  <span className={cn("min-w-0 flex-1 truncate", used.has(field.key) && "font-medium")}>{field.label}</span>
                </button>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button type="button" variant="ghost" size="icon-xs" aria-label={`Add ${field.label} to…`}>
                      <IconPlus />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuLabel>Add {field.label} to</DropdownMenuLabel>
                    {ZONES.filter(({ zone }) => field.kind !== "measure" || zone === "values").map(({ zone, label }) => (
                      <DropdownMenuItem key={zone} onSelect={() => onChange(addToZone(config, field, zone))}>
                        {label}
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
              </li>
            )
          })}
          {!listed.length ? <li className="px-2 py-3 text-center text-sm text-muted-foreground">No field matches.</li> : null}
        </ul>
      </section>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1">
        {ZONES.map(({ zone, label }) => (
          <section key={zone} aria-label={label} className="flex min-w-0 flex-col gap-1.5">
            <h3 className="text-xs font-medium tracking-wide text-muted-foreground uppercase">{label}</h3>
            <ul className="flex min-h-11 flex-col gap-1 rounded-lg border border-dashed border-border p-1">
              {zoneItems[zone].length === 0 ? (
                <li className="px-2 py-2 text-xs text-muted-foreground">
                  {zone === "columns" ? "Up to 2 fields" : "None"}
                </li>
              ) : (
                zoneItems[zone].map((key, index) => {
                  const field = byKey.get(key)
                  if (!field) return null
                  const count = zoneItems[zone].length
                  return (
                    <li key={`${key}-${index}`} className="flex flex-col gap-1 rounded-md bg-muted/60 px-2 py-1.5">
                      <div className="flex items-center gap-1">
                        <KindIcon kind={field.kind} />
                        <span className="min-w-0 flex-1 truncate text-sm">{field.label}</span>
                        <Button type="button" variant="ghost" size="icon-xs" aria-label={`Move ${field.label} up`} disabled={index === 0} onClick={() => reorder(zone, index, -1)}>
                          <IconArrowUp />
                        </Button>
                        <Button type="button" variant="ghost" size="icon-xs" aria-label={`Move ${field.label} down`} disabled={index === count - 1} onClick={() => reorder(zone, index, 1)}>
                          <IconArrowDown />
                        </Button>
                        <Button type="button" variant="ghost" size="icon-xs" aria-label={`Remove ${field.label} from ${label.toLowerCase()}`} onClick={() => remove(zone, index)}>
                          <IconX />
                        </Button>
                      </div>
                      {zone === "values" ? (
                        <ZoneSelect
                          label={`Summarise ${field.label} by`}
                          value={config.values[index].agg}
                          options={(field.kind === "measure" ? MEASURE_AGGS : DIMENSION_AGGS).map((agg) => ({ value: agg, label: AGG_LABELS[agg] }))}
                          onChange={(agg) =>
                            onChange({ ...config, values: config.values.map((v, i) => (i === index ? { ...v, agg: agg as PivotAgg } : v)) })
                          }
                        />
                      ) : null}
                      {(zone === "rows" || zone === "columns") && field.kind === "date" ? (
                        <ZoneSelect
                          label={`Group ${field.label} by`}
                          value={config.dateGrain[key] ?? "month"}
                          options={(Object.keys(GRAIN_LABELS) as DateGrain[]).map((grain) => ({ value: grain, label: GRAIN_LABELS[grain] }))}
                          onChange={(grain) => onChange({ ...config, dateGrain: { ...config.dateGrain, [key]: grain as DateGrain } })}
                        />
                      ) : null}
                      {zone === "filters" ? (
                        <FilterPicker
                          field={field}
                          rows={rows}
                          selected={config.filters[key]}
                          onApply={(values) => {
                            const filters = { ...config.filters }
                            if (values) filters[key] = values
                            else delete filters[key]
                            onChange({ ...config, filters })
                          }}
                        />
                      ) : null}
                    </li>
                  )
                })
              )}
            </ul>
          </section>
        ))}
      </div>
    </div>
  )
}

function ZoneSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: string
  options: { value: string; label: string }[]
  onChange: (value: string) => void
}) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger aria-label={label} className="w-full pl-4">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

/** Excel's value picker (search, select all, ticks with counts), on the loaded rows. */
function FilterPicker<T>({
  field,
  rows,
  selected,
  onApply,
}: {
  field: PivotField<T>
  rows: T[]
  selected: string[] | undefined
  onApply: (values: string[] | null) => void
}) {
  const [open, setOpen] = useState(false)
  const isDate = field.kind === "date"
  // The shared menu calls blanks BLANK; the pivot engine calls them PIVOT_BLANK.
  const toMenu = (value: string) => (isDate && value === PIVOT_BLANK ? BLANK : value)
  const fromMenu = (value: string) => (isDate && value === BLANK ? PIVOT_BLANK : value)
  const facets = useMemo<FacetValue[] | undefined>(
    () =>
      open
        ? fieldFacets(rows, field).map(({ value, count }) => ({ value: isDate && value === PIVOT_BLANK ? BLANK : value, label: value, count }))
        : undefined,
    [open, rows, field, isDate]
  )
  const summary = !selected ? "All" : selected.length === 1 ? selected[0] : `${selected.length} selected`

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button type="button" variant="outline" className="w-full justify-start" aria-label={`Filter ${field.label}: ${summary}`}>
          <IconFilter className={cn(selected && "text-primary")} />
          <span className="truncate">{summary}</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-[300px] p-0">
        <ColumnFilterMenu
          title={field.label}
          kind={isDate ? "date" : "list"}
          facets={facets}
          loading={false}
          error={false}
          selected={selected?.map((value) => ({ value: toMenu(value), label: value }))}
          onApply={(entries) => {
            onApply(entries ? entries.map((entry) => fromMenu(entry.value)) : null)
            setOpen(false)
          }}
          onCancel={() => setOpen(false)}
        />
      </PopoverContent>
    </Popover>
  )
}
