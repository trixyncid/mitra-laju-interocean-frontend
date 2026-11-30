"use client"

import { useMemo } from "react"
import Link from "next/link"
import { IconPlus } from "@tabler/icons-react"

import { getUserColumns } from "./columns"
import { DataTable } from "./data-table"
import ErrorPage from "@/components/error-page"
import { UserFilterProvider, userFilterParams } from "@/components/users/user-filter-provider"
import { Button } from "@/components/ui/button"
import TableSkeleton from "@/components/loading/table-skeleton"
import {
  DashboardPage,
  DashboardPageCard,
  DashboardPageHeader,
} from "@/components/layout/dashboard-page"
import { usePersistedTableState } from "@/hooks/use-persisted-table-state"
import { useRequireAdmin } from "@/hooks/use-require-admin"
import { useUsers } from "@/hooks/use-users"
import { useEntityHub } from "@/components/entities/entity-hub"
import { ListModeTabs, ListPivot, useListMode } from "@/components/pivot/list-pivot"
import { userKeys } from "@/lib/query-keys"
import { usersService } from "@/services/users.service"
import type { User } from "./columns"
import { USER_PIVOT_FIELDS, USER_PIVOT_PRESETS } from "./pivot-fields"

export default function UserManagementPage() {
  const {
    applied,
    page,
    pageSize,
    setApplied,
    setPage,
    setPageSize,
    isRestored,
  } = usePersistedTableState("users")
  const params = useMemo(
    () => ({ page, pageSize, ...userFilterParams(applied) }),
    [page, pageSize, applied]
  )
  const {
    isPending: isSessionPending,
    canViewUsers,
    canCreateUsers,
    canEditUsers,
    canDeleteUsers,
    isRedirecting,
  } = useRequireAdmin({ action: "view" })
  const [mode, setMode] = useListMode()
  const hub = useEntityHub()
  // Pivot: every user matching the table's search and column filters (sort doesn't matter).
  const pivotFilters = useMemo(() => {
    const { search, columns } = userFilterParams(applied)
    return { search, columns }
  }, [applied])
  const activeFilters = (applied.search ? 1 : 0) + Object.keys(pivotFilters.columns ?? {}).length
  const { data, isLoading, error } = useUsers(params, isRestored && mode === "table")
  const users = data?.items ?? []
  const pagination = data?.pagination ?? { page, pageSize, total: 0, totalPages: 1 }
  const columns = getUserColumns({ canEditUsers, canDeleteUsers })

  if (isSessionPending || isRedirecting || !canViewUsers) {
    return (
      <DashboardPage atmosphere>
        <DashboardPageCard>
          <TableSkeleton />
        </DashboardPageCard>
      </DashboardPage>
    )
  }

  if (error) {
    return <ErrorPage message={error.message} />
  }

  return (
    <DashboardPage atmosphere>
      <DashboardPageHeader
        title="Users"
        description="Everyone who can sign in to this system. Add people, give them a role, or stop someone from signing in. Their work is always kept."
        action={
          canCreateUsers ? (
            <Button asChild>
              <Link href="/dashboard/users/new">
                <IconPlus className="size-4" />
                New user
              </Link>
            </Button>
          ) : null
        }
      />

      <ListModeTabs mode={mode} onChange={setMode} label="Users view" />
      {mode === "pivot" && isRestored ? (
        <DashboardPageCard>
          <ListPivot<User>
            noun="users"
            queryKey={[...userKeys.lists(), "pivot", pivotFilters]}
            fetchPage={(page, size) => usersService.getAll({ ...pivotFilters, page, pageSize: size })}
            activeFilters={activeFilters}
            fields={USER_PIVOT_FIELDS}
            storageKey="users"
            presets={USER_PIVOT_PRESETS}
            getRowLabel={(row) => row.name}
            onOpenRecord={(row) => hub.openView("user", row.id, row.name)}
          />
        </DashboardPageCard>
      ) : (
      <UserFilterProvider
        applied={applied}
        onChange={({ columns: nextColumns, sort }) => setApplied({ ...applied, columns: nextColumns, sort })}
      >
        <DashboardPageCard>
          {!isRestored || isLoading ? (
            <TableSkeleton />
          ) : (
            <DataTable
              columns={columns}
              data={users}
              page={pagination.page}
              pageSize={pagination.pageSize}
              totalPages={pagination.totalPages}
              totalRows={pagination.total}
              applied={applied}
              onApply={setApplied}
              onPageChange={setPage}
              onPageSizeChange={setPageSize}
            />
          )}
        </DashboardPageCard>
      </UserFilterProvider>
      )}
    </DashboardPage>
  )
}
