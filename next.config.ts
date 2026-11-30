import type { NextConfig } from "next"

import { normalizeBackendUrl } from "./lib/backend-url"

const backendUrl =
  normalizeBackendUrl(process.env.NEXT_PUBLIC_BACKEND_URL) || "http://localhost:8001"

const isDev = process.env.NODE_ENV !== "production"

/**
 * Enforced now: no framing (clickjacking), no plugins, no <base> or form
 * hijacking. These cannot break a page.
 */
const enforcedCsp = [
  "frame-ancestors 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ")

/**
 * Report-only for now: the full policy. Watch the browser console for
 * "[Report Only]" violations, then move it into the enforced header.
 * API calls go through the same-origin /api-backend proxy; files and avatars
 * open from signed DigitalOcean Spaces links.
 */
const reportOnlyCsp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://*.digitaloceanspaces.com",
  "font-src 'self' data:",
  `connect-src 'self'${isDev ? " ws: http://localhost:*" : ""}`,
  "frame-src 'self' https://*.digitaloceanspaces.com",
  "frame-ancestors 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ")

const securityHeaders = [
  { key: "Content-Security-Policy", value: enforcedCsp },
  { key: "Content-Security-Policy-Report-Only", value: reportOnlyCsp },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  // Browsers ignore this over plain http, so it is harmless in local dev.
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
]

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // The user guide PDFs are read from disk by their route, not served from /public.
  outputFileTracingIncludes: { "/dashboard/guide/[file]": ["./guides/*.pdf"] },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }]
  },
  async rewrites() {
    return [
      {
        source: "/api-backend/:path*",
        destination: `${backendUrl}/:path*`,
      },
    ]
  },
}

export default nextConfig
