import type { ReactElement, ReactNode } from 'react';
import { render } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import type { Permission } from '@/types';
import { useAuth } from '@/store/auth';

interface Options {
  route?: string;
  permissions?: Permission[];
}

export function renderWithProviders(ui: ReactElement, { route = '/', permissions = [] }: Options = {}) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity }, mutations: { retry: false } },
  });
  useAuth.setState({ status: 'authenticated', permissions });

  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[route]}>{children}</MemoryRouter>
    </QueryClientProvider>
  );

  return { client, ...render(ui, { wrapper }) };
}
