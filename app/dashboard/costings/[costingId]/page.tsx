"use client"

import { use } from "react"
import { BackLink } from "@/components/layout/back-link"
import { useRouter } from "next/navigation"

import { CostingPanel } from "@/components/costings/costing-panel"
import { DashboardPage } from "@/components/layout/dashboard-page"

export default function CostingDetailPage({
  params,
}: {
  params: Promise<{ costingId: string }>
}) {
  const { costingId } = use(params)
  const router = useRouter()

  return (
    <DashboardPage>
      <div className="mb-4">
        <BackLink href="/dashboard/costings">Back to costing</BackLink>
      </div>
      <div className="mx-auto max-w-4xl overflow-hidden rounded-2xl surface">
        <CostingPanel
          costingId={costingId}
          showOpenFullPage={false}
          onDeleted={() => router.push("/dashboard/costings")}
        />
      </div>
    </DashboardPage>
  )
}
