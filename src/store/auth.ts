import { create } from 'zustand';

const STORAGE = 'anton-auth-token';
const LEGACY_STORAGE = 'anton-admin-token';

type AuthState = {
  token: string | null;
  setToken: (token: string | null) => void;
};

function storedToken(): string | null {
  try {
    const token = localStorage.getItem(STORAGE);
    if (token) return token;
    const legacy = sessionStorage.getItem(LEGACY_STORAGE);
    if (legacy) {
      localStorage.setItem(STORAGE, legacy);
      sessionStorage.removeItem(LEGACY_STORAGE);
      return legacy;
    }
    return null;
  } catch {
    return null;
  }
}

export const useAuthStore = create<AuthState>((set) => ({
  token: storedToken(),
  setToken: (token) => {
    try {
      if (token) localStorage.setItem(STORAGE, token);
      else localStorage.removeItem(STORAGE);
      sessionStorage.removeItem(LEGACY_STORAGE);
    } catch {
      // ignore storage errors
    }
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

window.addEventListener('storage', (event) => {
  if (event.key === STORAGE || event.key === null) publishStoredToken();
});

export function setToken(token: string | null): void {
  useAuthStore.getState().setToken(token);
}

export function useAuthToken(): string | null {
  return useAuthStore((state) => state.token);
}

export function useAdminToken(): string | null {
  return useAuthToken();
}
