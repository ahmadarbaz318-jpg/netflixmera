import { useEffect, useState } from 'react';

export function usePWAStatus() {
  const [isOfflineReady, setIsOfflineReady] = useState(false);
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    let active = true;
    const checkServiceWorker = async () => {
      if (!('serviceWorker' in navigator)) return;
      try {
        if (navigator.serviceWorker.controller) {
          if (active) setIsOfflineReady(true);
          return;
        }
        const reg = await navigator.serviceWorker.getRegistration();
        if (active && reg?.active) {
          setIsOfflineReady(true);
        }
        if (reg) {
          reg.addEventListener('updatefound', () => {
            const worker = reg.installing;
            worker?.addEventListener('statechange', () => {
              if (active && worker.state === 'activated') {
                setIsOfflineReady(true);
              }
            });
          });
        }
      } catch {
        // Ignore restricted SW contexts
      }
    };

    checkServiceWorker();

    const handleControllerChange = () => {
      if (active) setIsOfflineReady(true);
    };

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener(
        'controllerchange',
        handleControllerChange
      );
    }

    return () => {
      active = false;
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.removeEventListener(
          'controllerchange',
          handleControllerChange
        );
      }
    };
  }, []);

  return { isOfflineReady, isOnline };
}
