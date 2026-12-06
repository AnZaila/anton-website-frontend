import { create } from 'zustand';

const STORAGE = 'anton-admin-token';

type AuthState = {
  token: string | null;
  setToken: (token: string | null) => void;
};

export const useAuthStore = create<AuthState>((set) => ({
  token: sessionStorage.getItem(STORAGE),
  setToken: (token) => {
    if (token) sessionStorage.setItem(STORAGE, token);
    else sessionStorage.removeItem(STORAGE);
    set({ token });
  },
}));

export function getToken(): string | null {
  return useAuthStore.getState().token;
}

export function setToken(token: string | null): void {
  useAuthStore.getState().setToken(token);
}

export function useAdminToken(): string | null {
  return useAuthStore((state) => state.token);
}
