import { useEffect } from 'react';
import { useIsFetching } from '@tanstack/react-query';
import NProgress from 'nprogress';
import 'nprogress/nprogress.css';

NProgress.configure({ showSpinner: false, trickleSpeed: 120 });

export function NavigationProgress() {
  const fetching = useIsFetching();

  useEffect(() => {
    if (fetching > 0) NProgress.start();
    else NProgress.done();
  }, [fetching]);

  useEffect(() => {
    return () => {
      NProgress.done();
    };
  }, []);

  return null;
}
