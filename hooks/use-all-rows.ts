import { useCallback, useState } from "react"
import { useQuery, type QueryKey } from "@tanstack/react-query"

const PAGE_SIZE = 100
// shortcut: client-side paging up to 5,000 rows; move aggregation to the backend if lists grow past that.
export const ALL_ROWS_CAP = 5000
const CONCURRENCY = 4
/** Stable empty list, so pivots memoised on `rows` don't recompute every render. */
const NO_ROWS: never[] = []

export type FetchPage<T> = (
  page: number,
  pageSize: number
) => Promise<{ items: T[]; pagination: { totalPages: number; total: number } }>

/**
 * Every row of a server-paginated list (for the pivot): page 1 first, then the
 * rest a few pages at a time. `queryKey` must include the list's filters.
 */
export function useAllRows<T>({
  queryKey,
  fetchPage,
  enabled = true,
  cap = ALL_ROWS_CAP,
}: {
  queryKey: QueryKey
  fetchPage: FetchPage<T>
  enabled?: boolean
  cap?: number
}) {
  const [loaded, setLoaded] = useState({ rows: 0, total: 0 })

  const query = useQuery({
    queryKey: [...queryKey, "all-rows", cap],
    enabled,
    // Up to 50 requests per load: don't repeat them on every tab focus.
    refetchOnWindowFocus: false,
    queryFn: async () => {
      const first = await fetchPage(1, PAGE_SIZE)
      const total = first.pagination.total
      const lastPage = Math.min(first.pagination.totalPages, Math.ceil(cap / PAGE_SIZE))
      const pages: T[][] = [first.items]
      let count = first.items.length
      setLoaded({ rows: count, total })
      let next = 2
      const worker = async () => {
        while (next <= lastPage) {
          const page = next++
          const { items } = await fetchPage(page, PAGE_SIZE)
          pages[page - 1] = items
          count += items.length
          setLoaded({ rows: count, total })
        }
      }
      await Promise.all(Array.from({ length: CONCURRENCY }, worker))
      const rows = pages.flat().slice(0, cap)
      return { rows, total, capped: total > rows.length }
    },
  })

  const { refetch: refetchQuery } = query
  const refetch = useCallback(() => refetchQuery(), [refetchQuery])
  const target = Math.min(loaded.total, cap)

  return {
    rows: (query.data?.rows ?? NO_ROWS) as T[],
    total: query.data?.total ?? loaded.total,
    isLoading: query.isLoading,
    /** 0–1 while pages load; 1 when done. */
    progress: query.data ? 1 : target ? Math.min(1, loaded.rows / target) : 0,
    /** Rows loaded so far (for "Loading 300 of 1,240 rows…"). */
    loadedRows: query.data?.rows.length ?? loaded.rows,
    capped: query.data?.capped ?? false,
    error: query.error,
    refetch,
  }
}
