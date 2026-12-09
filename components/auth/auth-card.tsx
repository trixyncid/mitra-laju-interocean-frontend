import Image from "next/image"
import Link from "next/link"

import mliMark from "@/public/brand/mli-mark.png"

/** The centered card shared by the forgot-password and reset-password pages. */
export function AuthCard({
  title,
  description,
  children,
}: {
  title: string
  description: string
  children: React.ReactNode
}) {
  return (
    <main className="flex min-h-svh items-center justify-center bg-background p-4">
      <div className="w-full max-w-[440px] rounded-2xl surface px-6 py-8 sm:px-10 sm:py-10">
        <Image src={mliMark} alt="Mitra Laju Interocean" priority className="h-10 w-auto" />
        <h1 className="mt-8 text-[32px] font-medium leading-[1.1] tracking-[-0.03em] text-foreground">{title}</h1>
        <p className="mt-2 text-[15px] text-muted-foreground">{description}</p>
        <div className="mt-8">{children}</div>
        <Link href="/" className="mt-6 inline-block text-sm font-medium text-foreground hover:underline">
          ← Back to sign in
        </Link>
      </div>
    </main>
  )
}
