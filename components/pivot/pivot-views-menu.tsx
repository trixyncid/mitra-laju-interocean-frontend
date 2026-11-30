"use client"

import { useState } from "react"
import { IconBookmark, IconTrash } from "@tabler/icons-react"

import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import type { PivotConfig } from "@/lib/pivot"

export type PivotPreset = { name: string; config: Partial<PivotConfig> }

/** Built-in presets first, then this browser's saved views; save the current pivot by name. */
export function PivotViewsMenu({
  presets,
  saved,
  onLoad,
  onSave,
  onDelete,
}: {
  presets: PivotPreset[]
  saved: PivotPreset[]
  onLoad: (view: PivotPreset) => void
  onSave: (name: string) => void
  onDelete: (name: string) => void
}) {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState("")
  const trimmed = name.trim()

  const item = (view: PivotPreset, removable: boolean) => (
    <li key={`${removable}-${view.name}`} className="flex items-center gap-1">
      <button
        type="button"
        onClick={() => {
          onLoad(view)
          setOpen(false)
        }}
        className="min-w-0 flex-1 cursor-pointer truncate rounded-md px-2 py-1.5 text-left text-sm hover:bg-muted focus-visible:bg-muted focus-visible:outline-none"
      >
        {view.name}
      </button>
      {removable ? (
        <Button type="button" variant="ghost" size="icon-xs" aria-label={`Delete view ${view.name}`} onClick={() => onDelete(view.name)}>
          <IconTrash />
        </Button>
      ) : null}
    </li>
  )

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button type="button" variant="outline">
          <IconBookmark />
          Views
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-72 p-2">
        {presets.length ? (
          <>
            <p className="px-2 pt-1 pb-1 text-xs font-medium tracking-wide text-muted-foreground uppercase">Presets</p>
            <ul>{presets.map((view) => item(view, false))}</ul>
          </>
        ) : null}
        <p className="px-2 pt-2 pb-1 text-xs font-medium tracking-wide text-muted-foreground uppercase">Saved views</p>
        {saved.length ? (
          <ul>{saved.map((view) => item(view, true))}</ul>
        ) : (
          <p className="px-2 py-1.5 text-sm text-muted-foreground">No saved views yet.</p>
        )}
        <form
          className="mt-2 flex gap-2 border-t border-border px-1 pt-2"
          onSubmit={(event) => {
            event.preventDefault()
            if (!trimmed) return
            onSave(trimmed)
            setName("")
          }}
        >
          <label className="min-w-0 flex-1">
            <span className="sr-only">View name</span>
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Name this view"
              maxLength={60}
              className="h-8 w-full rounded-full border border-border bg-card px-3 text-sm outline-none placeholder:text-muted-foreground focus:border-input focus:ring-[3px] focus:ring-ring/40"
            />
          </label>
          <Button type="submit" disabled={!trimmed}>
            Save
          </Button>
        </form>
      </PopoverContent>
    </Popover>
  )
}
