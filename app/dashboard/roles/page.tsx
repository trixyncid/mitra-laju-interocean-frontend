"use client"

import Link from "next/link"
import { IconPlus, IconSearch, IconShieldLock } from "@tabler/icons-react"
import { useMemo, useState } from "react"

import ErrorPage from "@/components/error-page"
import { RoleCard } from "@/components/admin/role-card"
import { Button } from "@/components/ui/button"
import TableSkeleton from "@/components/loading/table-skeleton"
import { DashboardPage, DashboardPageCard, DashboardPageHeader } from "@/components/layout/dashboard-page"
import { useRequireSystemAdmin } from "@/hooks/use-require-system-admin"
import { useDeleteRole, useRoles } from "@/hooks/use-roles"

export default function RoleManagementPage() {
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState("")
  const params = useMemo(
    () => ({ page, pageSize: 20, search: search || undefined }),
    [page, search]
  )
  const { isPending: isSessionPending, isSystemAdmin, isRedirecting } =
    useRequireSystemAdmin()
  const { data, isLoading, error } = useRoles(params)
  const deleteRole = useDeleteRole()
  const roles = data?.items ?? []
  const pagination = data?.pagination ?? { page, pageSize: 20, total: 0, totalPages: 1 }

  if (isSessionPending || isRedirecting || !isSystemAdmin) {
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
        title="Roles"
        description="A role is a set of pages a person can open and change. Give each user one role on the Users page."
        action={
          <Button asChild>
            <Link href="/dashboard/roles/new">
              <IconPlus className="size-4" />
              New role
            </Link>
          </Button>
        }
      />

      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <label className="surface relative flex h-11 w-full items-center rounded-full sm:max-w-sm">
          <IconSearch className="pointer-events-none absolute left-4 size-4 text-muted-foreground" />
          <span className="sr-only">Search roles</span>
          <input
            className="h-full w-full rounded-full bg-transparent pr-4 pl-11 text-sm outline-none placeholder:text-muted-foreground focus-visible:ring-[3px] focus-visible:ring-ring/30"
            placeholder="Search by role name or code…"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
          />
        </label>
      </div>

      {isLoading ? (
        <DashboardPageCard>
          <TableSkeleton />
        </DashboardPageCard>
      ) : roles.length === 0 ? (
        <div className="surface flex flex-col items-center gap-3 rounded-2xl px-6 py-14 text-center">
          <span className="surface-inset flex size-12 items-center justify-center rounded-full text-muted-foreground">
            <IconShieldLock className="size-6" />
          </span>
          <p className="font-medium text-foreground">No roles found</p>
          <p className="max-w-sm text-sm text-muted-foreground">Try another name, or make a new role.</p>
        </div>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {roles.map((role) => (
            <RoleCard
              key={role.id}
              role={role}
              onDelete={(onSuccess) => deleteRole.mutate(role.id, { onSuccess })}
              deleting={deleteRole.isPending}
            />
          ))}
        </ul>
      )}

      {pagination.totalPages > 1 ? (
        <div className="mt-6 flex items-center justify-between text-sm text-muted-foreground">
          <span>
            Page {pagination.page} of {pagination.totalPages}
          </span>
          <div className="flex gap-2">
            <Button
              variant="outline"
              disabled={pagination.page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      ) : null}
    </DashboardPage>
  )
}
