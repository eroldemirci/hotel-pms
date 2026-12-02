import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, vi } from 'vitest';

vi.mock('@/i18n', async () => import('./i18n'));

afterEach(() => {
  cleanup();
  localStorage.clear();
});
