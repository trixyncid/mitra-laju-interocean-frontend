"use client"

import { BackLink } from "@/components/layout/back-link"
import { IconUserPlus } from "@tabler/icons-react"

import UserForm from "@/components/forms/user-form"
import { AccessBadgePreview } from "@/components/admin/access-badge-preview"
import TableSkeleton from "@/components/loading/table-skeleton"
import { PermissionFallback } from "@/components/permission-fallback"
import { DashboardPage, DashboardPageCard } from "@/components/layout/dashboard-page"
import { useRequireAdmin } from "@/hooks/use-require-admin"

export default function NewUserPage() {
  const { isPending, canCreateUsers } = useRequireAdmin({
    action: "create",
    redirect: false,
  })

  if (isPending) {
    return (
      <DashboardPage atmosphere>
        <DashboardPageCard>
          <TableSkeleton />
        </DashboardPageCard>
      </DashboardPage>
    )
  }

  if (!canCreateUsers) {
    return (
      <PermissionFallback
        title="New user"
        message="You cannot add users."
        backHref="/dashboard/users"
        backLabel="Back to users"
      />
    )
  }

  return (
    <DashboardPage atmosphere>
      <BackLink href="/dashboard/users">Back to users</BackLink>
      <header className="mb-6 flex items-center gap-4 lg:mb-8">
        <span className="brand-fill flex size-12 shrink-0 items-center justify-center rounded-2xl">
          <IconUserPlus className="size-6" />
        </span>
        <div className="min-w-0">
          <h1 className="text-headline-lg">New user</h1>
          <p className="text-body-md text-muted-foreground">
            Make an account so they can sign in. Their staff card fills in as you type.
          </p>
        </div>
      </header>
      <DashboardPageCard>
        <UserForm mode="create" renderPreview={(preview) => <AccessBadgePreview {...preview} />} />
      </DashboardPageCard>
    </DashboardPage>
  )
}
