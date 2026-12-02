import { StrictMode, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router-dom';
import { AppProviders } from './app/providers';
import { router } from './app/router';
import './i18n';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {/* Ceviri paketleri tembel yuklendigi icin en ustte bir Suspense siniri gerekir. */}
    <Suspense fallback={<div className="flex h-dvh items-center justify-center bg-canvas" />}>
      <AppProviders>
        <RouterProvider router={router} />
      </AppProviders>
    </Suspense>
  </StrictMode>,
);
