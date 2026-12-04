import React from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { createQueryClient } from '../api/queryClient';

// A fresh client per test: no retries, nothing shared between tests.
export const createTestQueryClient = () =>
  createQueryClient({ queries: { retry: false, gcTime: Infinity, staleTime: 0 } });

export const createQueryWrapper = (client = createTestQueryClient()) => {
  const Wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  return { client, Wrapper };
};
