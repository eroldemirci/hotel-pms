import { create } from 'zustand';
import type { AuthSession, LoginPayload, Permission, User } from '@/types';
import { authApi } from '@/api/services/auth.service';
import { tokenStore } from '@/api/http';

interface AuthState {
  user: User | null;
  permissions: Permission[];
  status: 'idle' | 'loading' | 'authenticated' | 'anonymous';
  /** Hata kodu (ceviri anahtari); metin gosterim katmaninda cevrilir. */
  errorCode: string | null;
  login: (payload: LoginPayload) => Promise<void>;
  logout: () => Promise<void>;
  bootstrap: () => Promise<void>;
  /** Yetki kontrolu. Tek izin veya izin listesinden herhangi biri sorgulanabilir. */
  can: (permission: Permission | Permission[]) => boolean;
}

export const useAuth = create<AuthState>((set, get) => ({
  user: null,
  permissions: [],
  status: 'idle',
  errorCode: null,

  login: async (payload) => {
    set({ status: 'loading', errorCode: null });
    try {
      const session: AuthSession = await authApi.login(payload);
      set({ user: session.user, permissions: session.permissions, status: 'authenticated', errorCode: null });
    } catch (error) {
      const code = (error as { code?: string }).code ?? 'login_failed';
      set({ status: 'anonymous', errorCode: code });
      throw error;
    }
  },

  logout: async () => {
    await authApi.logout().catch(() => undefined);
    tokenStore.clear();
    set({ user: null, permissions: [], status: 'anonymous', errorCode: null });
  },

  bootstrap: async () => {
    if (!tokenStore.get()) {
      set({ status: 'anonymous' });
      return;
    }
    set({ status: 'loading' });
    try {
      const session = await authApi.me();
      set({ user: session.user, permissions: session.permissions, status: 'authenticated' });
    } catch {
      tokenStore.clear();
      set({ user: null, permissions: [], status: 'anonymous' });
    }
  },

  can: (permission) => {
    const { permissions } = get();
    const list = Array.isArray(permission) ? permission : [permission];
    return list.some((item) => permissions.includes(item));
  },
}));
