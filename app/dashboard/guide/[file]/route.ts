import { readFile } from "node:fs/promises"
import path from "node:path"

// Kept out of /public: the guide shows real customers and staff, so it is only
// served under /dashboard, where the proxy turns away anyone not signed in.
const GUIDES: Record<string, { file: string; name: string }> = {
  "en.pdf": { file: "user-guide-en.pdf", name: "Mitra-Laju-User-Guide.pdf" },
  "id.pdf": { file: "user-guide-id.pdf", name: "Mitra-Laju-Panduan-Pengguna.pdf" },
}

export async function GET(request: Request, { params }: { params: Promise<{ file: string }> }) {
  const guide = GUIDES[(await params).file]
  if (!guide) return new Response("Not found", { status: 404 })

  const body = await readFile(path.join(process.cwd(), "guides", guide.file))
  const download = new URL(request.url).searchParams.has("download")
  return new Response(new Uint8Array(body), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `${download ? "attachment" : "inline"}; filename="${guide.name}"`,
      "Cache-Control": "private, max-age=3600",
    },
  })
}
