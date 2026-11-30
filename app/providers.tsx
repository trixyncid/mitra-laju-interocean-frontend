"use client"

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";

import { isRetryableQueryError } from "@/lib/api-client";
import { toastMutationError } from "@/lib/mutation-error";

export function Providers({ children }: { children: React.ReactNode }) {
    const [queryClient] = useState(() => new QueryClient({
        defaultOptions: {
            queries: {
                refetchOnWindowFocus: false,
                staleTime: 60_000,
                // Show "no access" / "not found" at once instead of after ~8 s of retries.
                retry: (failureCount, error) => failureCount < 3 && isRetryableQueryError(error),
            },
            mutations: {
                onError: toastMutationError,
            },
        },
    }));

    return (
        <QueryClientProvider client={queryClient}>
            {children}
        </QueryClientProvider>
    )
}
