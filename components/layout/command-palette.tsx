"use client"

import { useEffect, useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import { Command } from "cmdk"
import { useQuery } from "@tanstack/react-query"
import { IconBook, IconCalculator, IconClock, IconLoader2, IconPlus, IconSearch, IconTag } from "@tabler/icons-react"

import { ENTITY_SEARCH, type SearchHit } from "@/components/entities/entity-search"
import { useEntityHub, type JobRef } from "@/components/entities/entity-hub"
import { useAddToJobAccess } from "@/components/sales/add-to-job"
import { useSales } from "@/hooks/use-sales"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { ENTITIES, ENTITY_TYPES, type EntityType } from "@/lib/entities"
import type { NavLinkItem } from "@/lib/nav"

/** Open to everyone, so it isn't in the permission-filtered nav. */
const GUIDE_LINK: Omit<NavLinkItem, "module"> = {
  label: "User guide",
  href: "/dashboard/guide",
  icon: IconBook,
  description: "How to use the system, step by step (English and Bahasa Indonesia)",
}

const MIN_QUERY = 2
/** How many jobs "Add to a job" offers: the one on screen, then search hits and recent ones. */
const JOB_SHORTLIST = 3
const DEBOUNCE_MS = 250

const itemClass =
  "flex cursor-pointer items-center gap-3 rounded-lg px-2 py-2 text-sm data-[selected=true]:bg-muted"
const groupClass =
  "[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:pt-2 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:text-muted-foreground"

function useDebounced<T>(value: T, delay: number) {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(timer)
  }, [value, delay])
  return debounced
}

const matches = (query: string, ...texts: (string | undefined)[]) => {
  const q = query.trim().toLowerCase()
  return !q || texts.some((text) => text?.toLowerCase().includes(q))
}

/**
 * ⌘K: one box to find any record, open any page, or create anything.
 * Records open in the quick view, so you never lose your place.
 */
export function CommandPalette({
  links,
  open,
  onOpenChange,
}: {
  links: NavLinkItem[]
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const router = useRouter()
  const hub = useEntityHub()
  const [query, setQuery] = useState("")
  const search = useDebounced(query.trim(), DEBOUNCE_MS)

  // Only record types whose page this user can open (the nav already applied permissions and flags).
  const searchable = useMemo(() => {
    const modules = new Set(links.map((link) => link.module))
    return ENTITY_TYPES.filter((type) => ENTITY_SEARCH[type] && modules.has(ENTITIES[type].module))
  }, [links])

  const results = useQuery({
    queryKey: ["global-search", search, searchable],
    enabled: open && search.length >= MIN_QUERY,
    staleTime: 30_000,
    queryFn: async () => {
      const settled = await Promise.allSettled(searchable.map((type) => ENTITY_SEARCH[type]!(search)))
      return searchable
        .map((type, index) => {
          const outcome = settled[index]
          return { type, hits: outcome.status === "fulfilled" ? outcome.value : ([] as SearchHit[]) }
        })
        .filter((group) => group.hits.length > 0)
    },
  })

  const close = () => {
    onOpenChange(false)
    setQuery("")
  }

  const typing = query.trim().length >= MIN_QUERY
  const pages = [...links, GUIDE_LINK].filter((link) => matches(query, link.label, link.description))
  const creatable = hub.creatable.filter((type) => matches(query, `new ${ENTITIES[type].label}`, ENTITIES[type].plural))
  const recent = typing ? [] : hub.recent
  const searching = typing && (results.isFetching || search !== query.trim())
  const groups = typing ? (results.data ?? []) : []

  // "Add cost / selling to <job>": the job on screen, jobs found by the search, recently opened jobs.
  const addAccess = useAddToJobAccess()
  const { data: currentJob } = useSales(open && hub.currentJobId ? hub.currentJobId : "")
  const salesHits = groups.find((group) => group.type === "sales")?.hits ?? []
  const jobCandidates: JobRef[] = [
    ...(currentJob ? [{ id: currentJob.id, salesNumber: currentJob.salesNumber }] : []),
    ...salesHits.map((hit) => ({ id: hit.id, salesNumber: hit.title })),
    ...hub.recent.filter((r) => r.type === "sales").map((r) => ({ id: r.id, salesNumber: r.title })),
  ]
  const jobs = jobCandidates.filter((job, i) => jobCandidates.findIndex((j) => j.id === job.id) === i).slice(0, JOB_SHORTLIST)
  const hitIds = new Set(salesHits.map((hit) => hit.id))
  const jobActions = jobs
    .flatMap((job) =>
      (["costings", "sellings"] as const)
        .filter((kind) => addAccess.can(kind))
        .map((kind) => ({ job, kind, label: `Add ${kind === "costings" ? "cost" : "selling"} to ${job.salesNumber}` }))
    )
    .filter((action) => !typing || hitIds.has(action.job.id) || matches(query, action.label))

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? onOpenChange(true) : close())}>
      <DialogContent showCloseButton={false} className="overflow-hidden p-0 sm:max-w-2xl">
        <DialogTitle className="sr-only">Search everything</DialogTitle>
        <DialogDescription className="sr-only">
          Find any record, open any page, or create something new.
        </DialogDescription>
        <Command className="flex flex-col" loop shouldFilter={false}>
          <div className="flex items-center gap-3 border-b border-border px-5">
            {searching ? (
              <IconLoader2 className="size-5 animate-spin text-muted-foreground" aria-hidden />
            ) : (
              <IconSearch className="size-5 text-muted-foreground" aria-hidden />
            )}
            <Command.Input
              autoFocus
              value={query}
              onValueChange={setQuery}
              placeholder="Search shipments, jobs, invoices, customers… or type a page"
              className="h-14 flex-1 bg-transparent text-[15px] outline-none placeholder:text-muted-foreground"
            />
            <kbd className="rounded-full border border-border px-2 py-0.5 text-[11px] text-muted-foreground">Esc</kbd>
          </div>
          <Command.List className="max-h-[min(70vh,32rem)] overflow-y-auto p-2">
            {searching && !groups.length ? (
              <p className="py-10 text-center text-sm text-muted-foreground">Searching…</p>
            ) : null}
            {!searching && !groups.length && !pages.length && !creatable.length && !recent.length && !jobActions.length ? (
              <p className="py-10 text-center text-sm text-muted-foreground">
                {typing ? `Nothing found for “${query.trim()}”.` : "Start typing to search."}
              </p>
            ) : null}

            {recent.length ? (
              <Command.Group heading="Recently viewed" className={groupClass}>
                {recent.map((record) => {
                  const Icon = ENTITIES[record.type].icon
                  return (
                    <Command.Item
                      key={`${record.type}:${record.id}`}
                      value={`recent ${record.type} ${record.id}`}
                      onSelect={() => {
                        close()
                        hub.openView(record.type, record.id, record.title)
                      }}
                      className={itemClass}
                    >
                      <IconClock className="size-4 text-muted-foreground" aria-hidden />
                      <span className="truncate font-medium">{record.title}</span>
                      <span className="ml-auto flex shrink-0 items-center gap-1 text-xs text-muted-foreground">
                        <Icon className="size-3.5" aria-hidden />
                        {ENTITIES[record.type].label}
                      </span>
                    </Command.Item>
                  )
                })}
              </Command.Group>
            ) : null}

            {groups.map(({ type, hits }) => {
              const meta = ENTITIES[type]
              return (
                <Command.Group key={type} heading={meta.plural} className={groupClass}>
                  {hits.map((hit) => (
                    <Command.Item
                      key={hit.id}
                      value={`${type} ${hit.id}`}
                      onSelect={() => {
                        close()
                        hub.openView(type, hit.id, hit.title)
                      }}
                      className={itemClass}
                    >
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-border bg-card">
                        <meta.icon className="size-4" aria-hidden />
                      </span>
                      <span className="flex min-w-0 flex-col">
                        <span className="truncate font-medium">{hit.title}</span>
                        {hit.subtitle ? <span className="truncate text-xs text-muted-foreground">{hit.subtitle}</span> : null}
                      </span>
                    </Command.Item>
                  ))}
                  <Command.Item
                    value={`all ${type}`}
                    onSelect={() => {
                      close()
                      router.push(meta.listHref)
                    }}
                    className={`${itemClass} text-muted-foreground`}
                  >
                    <span className="pl-11 text-xs">See all {meta.plural.toLowerCase()}</span>
                  </Command.Item>
                </Command.Group>
              )
            })}

            {jobActions.length ? (
              <Command.Group heading="Add to a job" className={groupClass}>
                {jobActions.map(({ job, kind, label }) => {
                  const Icon = kind === "costings" ? IconCalculator : IconTag
                  return (
                    <Command.Item
                      key={`${job.id}:${kind}`}
                      value={`add ${kind} ${job.id}`}
                      onSelect={() => {
                        close()
                        hub.addToJob(job, kind)
                      }}
                      className={itemClass}
                    >
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-border bg-card">
                        <Icon className="size-4" aria-hidden />
                      </span>
                      <span className="truncate font-medium">{label}</span>
                      {job.id === hub.currentJobId ? (
                        <span className="ml-auto shrink-0 text-xs text-muted-foreground">On screen</span>
                      ) : null}
                    </Command.Item>
                  )
                })}
              </Command.Group>
            ) : null}

            {creatable.length ? (
              <Command.Group heading="Create" className={groupClass}>
                {creatable.map((type: EntityType) => {
                  const meta = ENTITIES[type]
                  return (
                    <Command.Item
                      key={type}
                      value={`create ${type}`}
                      onSelect={() => {
                        close()
                        hub.create(type)
                      }}
                      className={itemClass}
                    >
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-full brand-fill">
                        <IconPlus className="size-4" aria-hidden />
                      </span>
                      <span className="font-medium">New {meta.label.toLowerCase()}</span>
                    </Command.Item>
                  )
                })}
              </Command.Group>
            ) : null}

            {pages.length ? (
              <Command.Group heading="Go to" className={groupClass}>
                {pages.map((item) => (
                  <Command.Item
                    key={item.href}
                    value={`page ${item.href}`}
                    onSelect={() => {
                      close()
                      router.push(item.href)
                    }}
                    className={itemClass}
                  >
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-border bg-card">
                      <item.icon className="size-4" aria-hidden />
                    </span>
                    <span className="font-medium">{item.label}</span>
                    {item.description ? <span className="truncate text-muted-foreground">{item.description}</span> : null}
                  </Command.Item>
                ))}
              </Command.Group>
            ) : null}
          </Command.List>
          <div className="flex items-center gap-4 border-t border-border px-5 py-2 text-[11px] text-muted-foreground">
            <span>↑↓ to move</span>
            <span>↵ to open</span>
            <span className="ml-auto">⌘K anywhere · N to create</span>
          </div>
        </Command>
      </DialogContent>
    </Dialog>
  )
}
