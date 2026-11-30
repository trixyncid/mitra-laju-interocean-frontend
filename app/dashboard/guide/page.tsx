"use client"

import Image from "next/image"
import Link from "next/link"
import {
  IconArrowUpRight,
  IconBook,
  IconCalculator,
  IconDownload,
  IconFileDollar,
  IconFileInvoice,
  IconReceipt,
  IconShip,
  IconTag,
} from "@tabler/icons-react"

import { DashboardPage, DashboardPageCard, DashboardPageHeader } from "@/components/layout/dashboard-page"
import { Button } from "@/components/ui/button"
import { usePermissions } from "@/hooks/use-permissions"

const GUIDES = [
  { lang: "en", title: "User Guide", language: "English", cover: "/images/guide/cover-en.png", pages: 33, read: "Read", download: "Download PDF" },
  {
    lang: "id",
    title: "Panduan Pengguna",
    language: "Bahasa Indonesia",
    cover: "/images/guide/cover-id.png",
    pages: 34,
    read: "Baca",
    download: "Unduh PDF",
  },
] as const

/** The business flow, in the order the guide walks through it. */
const STEPS = [
  { title: "Record the shipment", text: "Customer, route, vessel, booking, containers and documents.", href: "/dashboard/shipments", page: "Shipments", icon: IconShip },
  { title: "Open its sales job", text: "One job per piece of work. This is where its profit lives.", href: "/dashboard/sales", page: "Sales jobs", icon: IconReceipt },
  { title: "Enter vendor invoices", text: "The bills we receive, split into their charges.", href: "/dashboard/vendor-invoices", page: "Vendor invoices", icon: IconFileDollar },
  { title: "Add costs to the job", text: "On the job, Add cost (or press C). Pick a vendor invoice line or type it in.", href: "/dashboard/costings", page: "Costing", icon: IconCalculator },
  { title: "Add sellings", text: "On the job, Add selling (or press S). Link the costs it covers to see the margin.", href: "/dashboard/sellings", page: "Selling", icon: IconTag },
  { title: "Bill the customer", text: "Create invoice on the job, print it, and Mark paid when the money arrives.", href: "/dashboard/customer-invoices", page: "Customer invoices", icon: IconFileInvoice },
]

const SHORTCUTS = [
  { keys: ["⌘", "K"], text: "Search everything" },
  { keys: ["N"], text: "Create something new" },
  { keys: ["C"], text: "Add cost (sales job open)" },
  { keys: ["S"], text: "Add selling (sales job open)" },
  { keys: ["Esc"], text: "Close a window or panel" },
]

export default function GuidePage() {
  const { canAccessRoute } = usePermissions()

  return (
    <DashboardPage atmosphere>
      <DashboardPageHeader
        title="User guide"
        description="How work flows through the system, from booking to payment, with screenshots of every step. Read it here or download the PDF."
      />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)]">
        <section aria-labelledby="guide-books" className="space-y-4">
          <h2 id="guide-books" className="text-headline-md font-semibold">
            The guide
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
            {GUIDES.map((guide) => (
              <DashboardPageCard key={guide.lang} className="flex flex-col gap-4 p-4">
                <a
                  href={`/dashboard/guide/${guide.lang}.pdf`}
                  target="_blank"
                  rel="noopener"
                  className="block overflow-hidden rounded-xl border border-border focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40"
                  aria-label={`${guide.read}: ${guide.title} (${guide.language})`}
                >
                  <Image src={guide.cover} alt="" width={480} height={679} className="h-auto w-full" />
                </a>
                <div>
                  <p className="font-medium text-foreground" lang={guide.lang}>
                    {guide.title}
                  </p>
                  <p className="text-sm text-muted-foreground">{guide.language} · {guide.pages} pages · PDF</p>
                </div>
                <div className="mt-auto flex flex-wrap gap-2">
                  <Button asChild>
                    <a href={`/dashboard/guide/${guide.lang}.pdf`} target="_blank" rel="noopener" lang={guide.lang}>
                      <IconBook />
                      {guide.read}
                    </a>
                  </Button>
                  <Button asChild variant="outline">
                    <a href={`/dashboard/guide/${guide.lang}.pdf?download`} lang={guide.lang}>
                      <IconDownload />
                      {guide.download}
                    </a>
                  </Button>
                </div>
              </DashboardPageCard>
            ))}
          </div>
        </section>

        <section aria-labelledby="guide-flow" className="space-y-4">
          <h2 id="guide-flow" className="text-headline-md font-semibold">
            The work, step by step
          </h2>
          <DashboardPageCard className="p-2 sm:p-3">
            <ol className="divide-y divide-border">
              {STEPS.map((step, index) => (
                <li key={step.href} className="flex items-start gap-4 p-3 sm:p-4">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-full brand-fill">
                    <step.icon className="size-5" aria-hidden />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium tracking-wide text-primary uppercase">Step {index + 1}</p>
                    <p className="font-medium text-foreground">{step.title}</p>
                    <p className="text-sm text-muted-foreground">{step.text}</p>
                  </div>
                  {canAccessRoute(step.href) ? (
                    <Button asChild variant="ghost" size="icon" title={`Open ${step.page}`} className="shrink-0 text-muted-foreground hover:text-foreground">
                      <Link href={step.href} aria-label={`Open ${step.page}`}>
                        <IconArrowUpRight />
                      </Link>
                    </Button>
                  ) : null}
                </li>
              ))}
            </ol>
          </DashboardPageCard>

          <DashboardPageCard className="p-5">
            <h3 className="mb-3 font-medium text-foreground">Shortcuts</h3>
            <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
              {SHORTCUTS.map((shortcut) => (
                <div key={shortcut.text} className="flex items-center gap-3">
                  <dt className="flex shrink-0 gap-1">
                    {shortcut.keys.map((key) => (
                      <kbd key={key} className="rounded border border-border bg-card px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                        {key}
                      </kbd>
                    ))}
                  </dt>
                  <dd className="text-muted-foreground">{shortcut.text}</dd>
                </div>
              ))}
            </dl>
          </DashboardPageCard>
        </section>
      </div>
    </DashboardPage>
  )
}
