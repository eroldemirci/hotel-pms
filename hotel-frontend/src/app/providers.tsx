import { useEffect, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'sonner';
import { useAuth } from '@/store/auth';
import { initTheme, useUi } from '@/store/ui';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

export function AppProviders({ children }: { children: ReactNode }) {
  const bootstrap = useAuth((state) => state.bootstrap);
  const logout = useAuth((state) => state.logout);
  const theme = useUi((state) => state.theme);

  useEffect(() => {
    initTheme();
    void bootstrap();
  }, [bootstrap]);

  // Fired by the http layer when the refresh token is rejected.
  useEffect(() => {
    const handler = () => void logout();
    window.addEventListener('hpms:unauthorized', handler);
    return () => window.removeEventListener('hpms:unauthorized', handler);
  }, [logout]);

  return (
    <QueryClientProvider client={queryClient}>
      {children}
      <Toaster
        position="top-right"
        theme={theme}
        richColors
        closeButton
        toastOptions={{ style: { fontFamily: 'inherit' } }}
      />
    </QueryClientProvider>
  );
}
