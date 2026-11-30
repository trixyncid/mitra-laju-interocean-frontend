"use client"

import { use } from "react"
import { BackLink } from "@/components/layout/back-link"
import { useRouter } from "next/navigation"

import { DashboardPage } from "@/components/layout/dashboard-page"
import { SellingPanel } from "@/components/sellings/selling-panel"

export default function SellingDetailPage({ params }: { params: Promise<{ sellingId: string }> }) {
  const { sellingId } = use(params)
  const router = useRouter()
  return (
    <DashboardPage>
      <div className="mb-4">
        <BackLink href="/dashboard/sellings">Back to selling</BackLink>
      </div>
      <div className="mx-auto max-w-4xl overflow-hidden rounded-2xl surface">
        <SellingPanel sellingId={sellingId} showOpenFullPage={false} onDeleted={() => router.push("/dashboard/sellings")} />
      </div>
    </DashboardPage>
  )
}
