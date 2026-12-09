"use client"

import { Suspense, useState } from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { useForm } from "@tanstack/react-form"
import { Loader2Icon } from "lucide-react"

import { AuthCard } from "@/components/auth/auth-card"
import { Button } from "@/components/ui/button"
import { TextField } from "@/components/ui/text-field"
import { authClient } from "@/lib/auth-client"
import { fieldError } from "@/lib/form-field"
import { newPasswordSchema } from "@/lib/schemas/common"
import { zodOnChange } from "@/lib/zod-form"

function ExpiredLink() {
  return (
    <AuthCard title="Link expired" description="This reset link is invalid or has expired. Request a new one.">
      <Button asChild className="w-full">
        <Link href="/forgot-password">Request a new link</Link>
      </Button>
    </AuthCard>
  )
}

function ResetPasswordForm() {
  const token = useSearchParams().get("token")
  const [done, setDone] = useState(false)
  const [expired, setExpired] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const form = useForm({
    defaultValues: { newPassword: "", confirmPassword: "" },
    onSubmit: async ({ value }) => {
      setError(null)
      const { error } = await authClient.resetPassword({ newPassword: value.newPassword, token: token ?? "" })
      if (error) {
        if (error.code === "INVALID_TOKEN") return setExpired(true)
        setError(
          error.status === 429
            ? "Too many attempts. Wait a minute and try again."
            : error.message || "We couldn't reset your password. Please try again."
        )
        return
      }
      setDone(true)
    },
  })

  if (!token || expired) return <ExpiredLink />

  if (done) {
    return (
      <AuthCard title="Password updated" description="Your password has been reset. Sign in with your new password.">
        <Button asChild className="w-full">
          <Link href="/">Go to sign in</Link>
        </Button>
      </AuthCard>
    )
  }

  return (
    <AuthCard title="Set a new password" description="Choose a new password for your account. You'll be signed out on all devices.">
      <form
        noValidate
        className="flex flex-col gap-5"
        onSubmit={(e) => {
          e.preventDefault()
          e.stopPropagation()
          void form.handleSubmit()
        }}
      >
        <form.Field
          name="newPassword"
          validators={{ onChange: zodOnChange(newPasswordSchema), onSubmit: zodOnChange(newPasswordSchema) }}
        >
          {(field) => (
            <TextField
              label="New password"
              required
              id={field.name}
              name={field.name}
              type="password"
              autoComplete="new-password"
              value={field.state.value}
              onBlur={field.handleBlur}
              onChange={(e) => field.handleChange(e.target.value)}
              error={fieldError(field.state.meta.errors)}
            />
          )}
        </form.Field>
        <form.Field
          name="confirmPassword"
          validators={{
            onChangeListenTo: ["newPassword"],
            onChange: ({ value, fieldApi }) =>
              value !== fieldApi.form.getFieldValue("newPassword") ? "Passwords don't match" : undefined,
          }}
        >
          {(field) => (
            <TextField
              label="Confirm new password"
              required
              id={field.name}
              name={field.name}
              type="password"
              autoComplete="new-password"
              value={field.state.value}
              onBlur={field.handleBlur}
              onChange={(e) => field.handleChange(e.target.value)}
              error={fieldError(field.state.meta.errors) ?? error ?? undefined}
            />
          )}
        </form.Field>
        <form.Subscribe selector={(state) => state.isSubmitting}>
          {(isSubmitting) => (
            <Button type="submit" disabled={isSubmitting} className="w-full">
              {isSubmitting ? (
                <>
                  <Loader2Icon className="size-4 animate-spin" />
                  Saving…
                </>
              ) : (
                "Reset password"
              )}
            </Button>
          )}
        </form.Subscribe>
      </form>
    </AuthCard>
  )
}

export default function ResetPasswordPage() {
  // useSearchParams needs a Suspense boundary for static rendering.
  return (
    <Suspense>
      <ResetPasswordForm />
    </Suspense>
  )
}
