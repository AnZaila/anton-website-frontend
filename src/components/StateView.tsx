import type { ReactNode } from 'react';

import { errorText } from '../api/client';

export function LoadingBlock() {
  return (
    <div aria-busy="true" aria-live="polite">
      <span className="skeleton skeleton-title" />
      <span className="skeleton skeleton-line" />
      <span className="skeleton skeleton-line short" />
    </div>
  );
}

export function ErrorBlock({
  error,
  onRetry,
}: {
  error: unknown;
  onRetry?: () => void;
}) {
  return (
    <div className="notice" role="alert">
      <p>{errorText(error)}</p>
      {onRetry ? (
        <button className="button-quiet" type="button" onClick={onRetry}>
          再试一次
        </button>
      ) : null}
    </div>
  );
}

export function EmptyBlock({ children }: { children: ReactNode }) {
  return <p className="empty">{children}</p>;
}
