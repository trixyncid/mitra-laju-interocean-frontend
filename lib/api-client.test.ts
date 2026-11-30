import { describe, expect, test } from "bun:test"

import { isUnauthorizedError, UnauthorizedError } from "./api-client"

describe("UnauthorizedError", () => {
  test("isUnauthorizedError detects the 401 sentinel", () => {
    expect(isUnauthorizedError(new UnauthorizedError())).toBe(true)
    expect(isUnauthorizedError(new Error("You do not have permission to access this resource."))).toBe(
      false
    )
  })
})

describe("isRetryableQueryError", () => {
  test("does not retry client errors, retries the rest", async () => {
    const { ApiError, isRetryableQueryError } = await import("@/lib/api-client")
    expect(isRetryableQueryError(new ApiError("no access", 403))).toBe(false)
    expect(isRetryableQueryError(new ApiError("missing", 404))).toBe(false)
    expect(isRetryableQueryError(new ApiError("server", 500))).toBe(true)
    expect(isRetryableQueryError(new Error("network down"))).toBe(true)
  })
})
