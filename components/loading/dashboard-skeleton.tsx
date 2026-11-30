import { Skeleton } from "@/components/ui/skeleton"

const block = "bg-card"

/** Mirrors the overview: attention card, four KPI tiles, growth chart, customers. */
export default function DashboardSkeleton() {
  return (
    <div className="space-y-6 lg:space-y-8" aria-busy="true" aria-label="Loading dashboard">
      <Skeleton className={`h-56 rounded-2xl ${block}`} />
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:gap-5 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className={`h-[120px] rounded-2xl ${block}`} />
        ))}
      </div>
      <Skeleton className={`h-[380px] rounded-2xl ${block}`} />
      <div className="grid gap-4 lg:gap-5 xl:grid-cols-12">
        <Skeleton className={`h-80 rounded-2xl xl:col-span-7 ${block}`} />
        <Skeleton className={`h-80 rounded-2xl xl:col-span-5 ${block}`} />
      </div>
    </div>
  )
}
