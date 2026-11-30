"use client"

import { useRef, useState } from "react"
import { IconPhotoUp, IconRestore } from "@tabler/icons-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { useRemoveCompanyLogo, useUploadCompanyLogo } from "@/hooks/use-company"
import { DEFAULT_LOGO_SRC } from "@/lib/company-letterhead"

const TYPES = ["image/png", "image/jpeg", "image/webp"]
const MAX_BYTES = 2 * 1024 * 1024

/** The logo at the top of every invoice. Saves straight away, unlike the rest of the form. */
export function LogoField({ logoUrl, disabled }: { logoUrl: string | null; disabled: boolean }) {
  const input = useRef<HTMLInputElement>(null)
  const upload = useUploadCompanyLogo()
  const remove = useRemoveCompanyLogo()
  const [confirmReset, setConfirmReset] = useState(false)
  const busy = upload.isPending || remove.isPending

  const pick = (file: File | undefined) => {
    if (!file) return
    if (!TYPES.includes(file.type)) return void toast.error("Choose a PNG, JPG or WebP image.")
    if (file.size > MAX_BYTES) return void toast.error("The logo must be smaller than 2 MB.")
    upload.mutate(file)
  }

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
      {/* White, like the paper it prints on. */}
      <div className="flex h-24 w-full shrink-0 items-center justify-center rounded-2xl border border-border bg-white p-3 sm:w-44">
        {/* eslint-disable-next-line @next/next/no-img-element -- a short-lived signed link */}
        <img
          src={logoUrl ?? DEFAULT_LOGO_SRC}
          alt="Current invoice logo"
          className={busy ? "max-h-full max-w-full object-contain opacity-40" : "max-h-full max-w-full object-contain"}
        />
      </div>
      <div className="min-w-0 space-y-3">
        <p className="text-sm text-muted-foreground">
          {logoUrl ? "Your uploaded logo." : "The standard Mitra Laju logo."} PNG, JPG or WebP up to 2 MB. A wide logo on a
          white or transparent background prints best.
        </p>
        {disabled ? null : (
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" disabled={busy} onClick={() => input.current?.click()}>
              <IconPhotoUp />
              {upload.isPending ? "Uploading…" : logoUrl ? "Replace logo" : "Upload logo"}
            </Button>
            {logoUrl ? (
              <Button type="button" variant="outline" disabled={busy} onClick={() => setConfirmReset(true)}>
                <IconRestore />
                Use standard logo
              </Button>
            ) : null}
            <input
              ref={input}
              type="file"
              accept={TYPES.join(",")}
              className="sr-only"
              tabIndex={-1}
              aria-hidden
              onChange={(event) => {
                pick(event.target.files?.[0])
                event.target.value = ""
              }}
            />
          </div>
        )}
        {disabled ? null : <p className="text-xs text-muted-foreground">Logo changes save straight away.</p>}
      </div>

      <Dialog open={confirmReset} onOpenChange={(open) => !remove.isPending && setConfirmReset(open)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Go back to the standard logo?</DialogTitle>
            <DialogDescription>
              Your uploaded logo is removed and every invoice, including ones already issued, prints the standard Mitra
              Laju logo. You can upload a logo again at any time.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline" disabled={remove.isPending}>
                Cancel
              </Button>
            </DialogClose>
            <Button disabled={remove.isPending} onClick={() => remove.mutate(undefined, { onSuccess: () => setConfirmReset(false) })}>
              {remove.isPending ? "Removing…" : "Use standard logo"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
