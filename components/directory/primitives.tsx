"use client"

import { cn } from "@/lib/utils"

/** Soft colour pairs drawn from the shipment/status palette. */
const TINTS = [
  "bg-[var(--mli-export-container)] text-[var(--mli-on-export-container)]",
  "bg-[var(--mli-import-container)] text-[var(--mli-on-import-container)]",
  "bg-[var(--mli-domestic-container)] text-[var(--mli-on-domestic-container)]",
  "bg-[var(--mli-backup-container)] text-[var(--mli-on-backup-container)]",
  "bg-[var(--mli-success-container)] text-[var(--mli-on-success-container)]",
  "bg-[var(--mli-draft-container)] text-[var(--mli-on-draft-container)]",
] as const

/** The same name always gets the same colour, so people learn to spot it. */
function tintFor(seed: string) {
  let hash = 0
  for (const char of seed) hash = (hash * 31 + char.charCodeAt(0)) | 0
  return TINTS[Math.abs(hash) % TINTS.length]
}

const LEGAL_PREFIXES = new Set(["PT", "CV", "UD", "PD", "TBK", "PT.", "CV."])

/** "PT Sinar Mas Agro" → "SM". Company prefixes are skipped. */
function initialsOf(name: string) {
  const words = name
    .trim()
    .split(/\s+/)
    .filter((word) => word && !LEGAL_PREFIXES.has(word.toUpperCase()))
  if (words.length === 0) return "?"
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase()
  return (words[0][0] + words[1][0]).toUpperCase()
}

export function Monogram({
  name,
  shape = "circle",
  className,
}: {
  name: string
  shape?: "circle" | "square"
  className?: string
}) {
  return (
    <span
      aria-hidden
      className={cn(
        "flex size-11 shrink-0 items-center justify-center text-sm font-semibold tracking-tight",
        shape === "circle" ? "rounded-full" : "rounded-xl",
        name.trim() ? tintFor(name) : "bg-muted text-muted-foreground",
        className
      )}
    >
      {name.trim() ? initialsOf(name) : "?"}
    </span>
  )
}

export function updatedByName(updatedBy: { name?: string } | string | null | undefined) {
  if (!updatedBy) return undefined
  return typeof updatedBy === "string" ? updatedBy : updatedBy.name
}
