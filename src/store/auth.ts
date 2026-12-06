import { create } from 'zustand';

const STORAGE = 'anton-admin-token';

type AuthState = {
  token: string | null;
  setToken: (token: string | null) => void;
};

function storedToken(): string | null {
  return sessionStorage.getItem(STORAGE);
}

export const useAuthStore = create<AuthState>((set) => ({
  token: storedToken(),
  setToken: (token) => {
    if (token) sessionStorage.setItem(STORAGE, token);
    else sessionStorage.removeItem(STORAGE);
    set({ token });
  },
}));

function publishStoredToken(): string | null {
  const token = storedToken();
  if (useAuthStore.getState().token !== token) useAuthStore.setState({ token });
  return token;
}

export function getToken(): string | null {
  return publishStoredToken();
}

window.addEventListener('focus', () => {
  publishStoredToken();
});

export function setToken(token: string | null): void {
  useAuthStore.getState().setToken(token);
}

export function useAdminToken(): string | null {
  return useAuthStore((state) => state.token);
}
