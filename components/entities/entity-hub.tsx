"use client"

import { createContext, Suspense, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react"
import dynamic from "next/dynamic"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { IconX } from "@tabler/icons-react"
import { toast } from "sonner"

import { ENTITY_CREATE } from "@/components/entities/entity-create"
import { ENTITY_VIEWS } from "@/components/entities/entity-views"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet"
import { usePermissions } from "@/hooks/use-permissions"
import { useSales } from "@/hooks/use-sales"
import type { SalesLineKind } from "@/services/sales.service"
import {
  currentJobIdFrom,
  decodeQuickView,
  encodeQuickView,
  ENTITIES,
  QUICK_VIEW_PARAM,
  type EntityType,
} from "@/lib/entities"

export type RecentRecord = { type: EntityType; id: string; title: string }
export type JobRef = { id: string; salesNumber: string }

// Loaded on demand: the add flow pulls in both line forms.
const AddToJobFlow = dynamic(() => import("@/components/sales/add-to-job").then((m) => m.AddToJobFlow), { ssr: false })

type EntityHub = {
  /** Opens the record in the side sheet over the current page. */
  openView: (type: EntityType, id: string, title?: string) => void
  /**
   * Opens the create dialog (or create page) for a record type. A new cost or
   * selling starts in `job`, or else in the job open on screen.
   */
  create: (type: EntityType, job?: JobRef) => void
  /** Add costs or sellings to a job from anywhere: pick free lines or create one. */
  addToJob: (job: JobRef, kind: SalesLineKind) => void
  /** The sales job open on screen (its page or quick view), if any. */
  currentJobId: string | null
  /** Record types this user may create, in menu order. */
  creatable: EntityType[]
  recent: RecentRecord[]
  remember: (record: RecentRecord) => void
}

const HubContext = createContext<EntityHub | null>(null)

export function useEntityHub() {
  const hub = useContext(HubContext)
  if (!hub) throw new Error("useEntityHub must be used inside <EntityHubProvider>")
  return hub
}

/** Like useEntityHub, but null outside the dashboard (e.g. print pages, tests). */
export function useOptionalEntityHub() {
  return useContext(HubContext)
}

const RECENT_KEY = "mli:recent-records"
const RECENT_MAX = 8

function readRecent(): RecentRecord[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]")
    return Array.isArray(parsed) ? parsed.filter((r) => r && ENTITIES[r.type as EntityType] && r.id) : []
  } catch {
    return []
  }
}

/** Menu order for "New": daily work first, reference data last. */
const CREATE_ORDER: EntityType[] = [
  "shipment",
  "sales",
  "costing",
  "selling",
  "customerInvoice",
  "vendorInvoice",
  "customer",
  "vendor",
  "port",
  "vessel",
  "service",
  "containerSize",
  "containerType",
  "user",
  "role",
]

/** Reports the job on screen; separate so only it waits on useSearchParams. */
function CurrentJobTracker({ onChange }: { onChange: (id: string | null) => void }) {
  const pathname = usePathname()
  const id = currentJobIdFrom(pathname, useSearchParams().get(QUICK_VIEW_PARAM))
  useEffect(() => onChange(id), [id, onChange])
  return null
}

/** Fetches the job (usually cached already) before starting the add flow. */
function AddToJobHost({ job, kind, onClose }: { job: JobRef; kind: SalesLineKind; onClose: () => void }) {
  const { data: sales, error } = useSales(job.id)
  useEffect(() => {
    if (error) {
      toast.error(`Could not open ${job.salesNumber || "the sales job"}: ${error.message}`)
      onClose()
    }
  }, [error, job.salesNumber, onClose])
  return sales ? <AddToJobFlow sales={sales} kind={kind} onClose={onClose} /> : null
}

export function EntityHubProvider({ children }: { children: ReactNode }) {
  const router = useRouter()
  const { can, canView } = usePermissions()
  const [currentJobId, setCurrentJobId] = useState<string | null>(null)
  const [creating, setCreating] = useState<{ type: EntityType; job?: JobRef } | null>(null)
  const [adding, setAdding] = useState<{ job: JobRef; kind: SalesLineKind } | null>(null)
  const [recent, setRecent] = useState<RecentRecord[]>(() => (typeof window === "undefined" ? [] : readRecent()))

  const remember = useCallback((record: RecentRecord) => {
    setRecent((current) => {
      const next = [record, ...current.filter((r) => !(r.type === record.type && r.id === record.id))].slice(0, RECENT_MAX)
      try {
        localStorage.setItem(RECENT_KEY, JSON.stringify(next))
      } catch {
        // Private mode or full storage: recents just won't persist.
      }
      return next
    })
  }, [])

  const openView = useCallback(
    (type: EntityType, id: string, title?: string) => {
      if (title) remember({ type, id, title })
      const meta = ENTITIES[type]
      // Types without a quick view yet still go somewhere useful.
      if (!ENTITY_VIEWS[type]) {
        router.push(meta.href ? meta.href(id) : meta.listHref)
        return
      }
      const params = new URLSearchParams(window.location.search)
      params.set(QUICK_VIEW_PARAM, encodeQuickView(type, id))
      router.push(`${window.location.pathname}?${params.toString()}`, { scroll: false })
    },
    [remember, router]
  )

  const creatable = useMemo(
    () => CREATE_ORDER.filter((type) => ENTITY_CREATE[type] && can(ENTITIES[type].module, "create")),
    [can]
  )

  const create = useCallback(
    (type: EntityType, job?: JobRef) => {
      const target = ENTITY_CREATE[type]
      if (!target) return
      if ("href" in target) router.push(target.href)
      else setCreating({ type, job: job ?? (currentJobId ? { id: currentJobId, salesNumber: "" } : undefined) })
    },
    [router, currentJobId]
  )

  const addToJob = useCallback((job: JobRef, kind: SalesLineKind) => setAdding({ job, kind }), [])
  const stopAdding = useCallback(() => setAdding(null), [])

  const hub = useMemo<EntityHub>(
    () => ({ openView, create, addToJob, currentJobId, creatable, recent, remember }),
    [openView, create, addToJob, currentJobId, creatable, recent, remember]
  )

  const target = creating ? ENTITY_CREATE[creating.type] : undefined
  const CreateDialog = target && "Dialog" in target ? target.Dialog : null

  return (
    <HubContext.Provider value={hub}>
      {children}
      <Suspense fallback={null}>
        <CurrentJobTracker onChange={setCurrentJobId} />
        <QuickViewSheet canView={canView} />
      </Suspense>
      {creating && CreateDialog ? (
        <CreateDialog
          key={creating.type}
          job={creating.job}
          onClose={() => setCreating(null)}
          onCreated={(id) => {
            const { type } = creating
            setCreating(null)
            if (id && ENTITY_VIEWS[type]) openView(type, id)
          }}
        />
      ) : null}
      {adding ? (
        <AddToJobHost key={`${adding.job.id}:${adding.kind}`} job={adding.job} kind={adding.kind} onClose={stopAdding} />
      ) : null}
    </HubContext.Provider>
  )
}

function QuickViewSheet({ canView }: { canView: (module: (typeof ENTITIES)[EntityType]["module"]) => boolean }) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const target = decodeQuickView(searchParams.get(QUICK_VIEW_PARAM))
  const View = target ? ENTITY_VIEWS[target.type] : undefined
  const allowed = target ? canView(ENTITIES[target.type].module) : false

  const close = () => {
    const params = new URLSearchParams(searchParams.toString())
    params.delete(QUICK_VIEW_PARAM)
    const query = params.toString()
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false })
  }

  const meta = target ? ENTITIES[target.type] : null

  return (
    <Sheet open={Boolean(target && View)} onOpenChange={(open) => !open && close()}>
      <SheetContent side="right" hideClose data-quick-view className="w-full gap-0 p-0 sm:max-w-xl">
        <SheetTitle className="sr-only">{meta ? `${meta.label} quick view` : "Quick view"}</SheetTitle>
        <SheetDescription className="sr-only">Close to go back to where you were.</SheetDescription>
        {target && View ? (
          allowed ? (
            <View key={`${target.type}:${target.id}`} id={target.id} onClose={close} />
          ) : (
            <div className="flex h-full flex-col items-center justify-center gap-3 p-8 text-center">
              <p className="text-sm text-muted-foreground">Your role can&apos;t open {meta?.plural.toLowerCase()}.</p>
              <Button variant="outline" onClick={close}>
                <IconX /> Close
              </Button>
            </div>
          )
        ) : null}
      </SheetContent>
    </Sheet>
  )
}
