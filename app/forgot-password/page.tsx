"use client"

import { useState } from "react"
import { useForm } from "@tanstack/react-form"
import { Loader2Icon } from "lucide-react"

import { AuthCard } from "@/components/auth/auth-card"
import { Button } from "@/components/ui/button"
import { TextField } from "@/components/ui/text-field"
import { authClient } from "@/lib/auth-client"
import { fieldError } from "@/lib/form-field"
import { emailSchema } from "@/lib/schemas/common"
import { zodOnChange } from "@/lib/zod-form"

export default function ForgotPasswordPage() {
  const [sentTo, setSentTo] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const form = useForm({
    defaultValues: { email: "" },
    onSubmit: async ({ value }) => {
      setError(null)
      const { error } = await authClient.requestPasswordReset({ email: value.email.trim() })
      if (error) {
        setError(
          error.status === 429
            ? "Too many reset requests. Wait a few minutes and try again."
            : "We couldn't send the reset email. Please try again."
        )
        return
      }
      setSentTo(value.email.trim())
    },
  })

  if (sentTo) {
    return (
      <AuthCard
        title="Check your email"
        description={`If an account exists for ${sentTo}, we've sent a link to reset your password. It expires in 1 hour.`}
      >
        <Button type="button" variant="outline" className="w-full" onClick={() => setSentTo(null)}>
          Use a different email
        </Button>
      </AuthCard>
    )
  }

  return (
    <AuthCard title="Forgot password?" description="Enter your account email and we'll send you a reset link.">
      <form
        noValidate
        className="flex flex-col gap-5"
        onSubmit={(e) => {
          e.preventDefault()
          e.stopPropagation()
          void form.handleSubmit()
        }}
      >
        <form.Field name="email" validators={{ onChange: zodOnChange(emailSchema), onSubmit: zodOnChange(emailSchema) }}>
          {(field) => (
            <TextField
              label="Email"
              required
              id={field.name}
              name={field.name}
              type="email"
              autoComplete="email"
              placeholder="you@company.com"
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
                  Sending…
                </>
              ) : (
                "Send reset link"
              )}
            </Button>
          )}
        </form.Subscribe>
      </form>
    </AuthCard>
  )
}
