"use client"

import { use } from "react"
import { BackLink } from "@/components/layout/back-link"
import { useRouter } from "next/navigation"

import { DashboardPage } from "@/components/layout/dashboard-page"
import { SalesPanel } from "@/components/sales/sales-panel"

export default function SalesDetailPage({ params }: { params: Promise<{ salesId: string }> }) {
  const { salesId } = use(params)
  const router = useRouter()
  return (
    <DashboardPage>
      <div className="mb-4">
        <BackLink href="/dashboard/sales">Back to sales</BackLink>
      </div>
      <div className="mx-auto max-w-4xl overflow-hidden rounded-2xl surface">
        <SalesPanel salesId={salesId} showOpenFullPage={false} onDeleted={() => router.push("/dashboard/sales")} />
      </div>
    </DashboardPage>
  )
}
