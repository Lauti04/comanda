import { useEffect } from 'react';

/**
 * Evita que la pantalla se apague en los dispositivos fijos del local (cocina, retiro, tótem).
 * El navegador libera el bloqueo al ocultar la pestaña, así que se pide de nuevo al volver.
 */
export function useWakeLock(): void {
  useEffect(() => {
    if (!('wakeLock' in navigator)) return;
    let lock: WakeLockSentinel | undefined;
    let disposed = false;

    const request = async () => {
      if (document.visibilityState !== 'visible') return;
      try {
        const next = await navigator.wakeLock.request('screen');
        if (disposed) void next.release();
        else lock = next;
      } catch {
        // Puede fallar con batería baja: la pantalla sigue funcionando igual.
      }
    };

    void request();
    document.addEventListener('visibilitychange', request);
    return () => {
      disposed = true;
      document.removeEventListener('visibilitychange', request);
      void lock?.release();
    };
  }, []);
}
