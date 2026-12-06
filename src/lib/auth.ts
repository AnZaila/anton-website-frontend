import { useEffect, useState } from 'react';

const STORAGE = 'anton-admin-token';
const EVENT = 'anton-auth';

export function getToken(): string | null {
  return sessionStorage.getItem(STORAGE);
}

export function setToken(token: string | null): void {
  if (token) sessionStorage.setItem(STORAGE, token);
  else sessionStorage.removeItem(STORAGE);
  window.dispatchEvent(new Event(EVENT));
}

export function useAdminToken(): string | null {
  const [token, set] = useState(getToken);
  useEffect(() => {
    const sync = () => set(getToken());
    window.addEventListener(EVENT, sync);
    return () => window.removeEventListener(EVENT, sync);
  }, []);
  return token;
}
