import { IconAlertTriangle } from "@tabler/icons-react"

import { Button } from "./ui/button"

/** Inline error card: keeps the nav usable instead of blocking the screen with a modal. */
export default function ErrorPage({
    title = "Couldn't load this page",
    message = "Check your internet connection, then try again.",
}: {
    title?: string
    message?: string
}) {
    return (
        <div role="alert" className="mx-auto my-10 flex w-full max-w-md flex-col items-center gap-3 rounded-xl border border-border bg-card px-6 py-8 text-center">
            <IconAlertTriangle className="size-8 text-destructive" aria-hidden />
            <h2 className="text-lg font-semibold text-foreground">{title}</h2>
            <p className="text-sm text-muted-foreground">{message}</p>
            <Button variant="outline" onClick={() => window.location.reload()}>Try again</Button>
        </div>
    )
}
