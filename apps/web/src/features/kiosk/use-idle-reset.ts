import { useCallback, useEffect, useRef, useState } from 'react';

const ACTIVITY_EVENTS = ['pointerdown', 'keydown', 'wheel', 'touchmove'] as const;

/**
 * Reinicia el tótem si nadie lo toca. Pasado `idleSeconds` llama a onIdle, y durante los
 * últimos `warningSeconds` devuelve los segundos que faltan, para mostrar el aviso.
 *
 * Con el aviso abierto, tocar la pantalla ya no cuenta como actividad: hay que elegir un botón.
 * Si no, el toque cerraría el aviso antes de que el botón reciba el clic.
 */
export function useIdleReset({
  enabled,
  idleSeconds,
  warningSeconds,
  onIdle,
}: {
  enabled: boolean;
  idleSeconds: number;
  warningSeconds: number;
  onIdle: () => void;
}) {
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  const deadline = useRef(0);
  const warning = useRef(false);
  const handler = useRef(onIdle);
  useEffect(() => {
    handler.current = onIdle;
  });

  const keepAlive = useCallback(() => {
    deadline.current = Date.now() + idleSeconds * 1000;
    warning.current = false;
    setSecondsLeft(null);
  }, [idleSeconds]);

  useEffect(() => {
    if (!enabled) return;
    deadline.current = Date.now() + idleSeconds * 1000;
    warning.current = false;

    const onActivity = () => {
      if (!warning.current) deadline.current = Date.now() + idleSeconds * 1000;
    };
    // Se compara contra una hora límite en vez de contar ticks: así no se atrasa
    // si el navegador frena los temporizadores.
    const timer = setInterval(() => {
      const left = Math.ceil((deadline.current - Date.now()) / 1000);
      if (left <= 0) {
        clearInterval(timer);
        handler.current();
      } else if (left <= warningSeconds) {
        warning.current = true;
        setSecondsLeft(left);
      }
    }, 250);

    ACTIVITY_EVENTS.forEach((type) =>
      window.addEventListener(type, onActivity, { passive: true, capture: true }),
    );
    return () => {
      clearInterval(timer);
      ACTIVITY_EVENTS.forEach((type) =>
        window.removeEventListener(type, onActivity, { capture: true }),
      );
      setSecondsLeft(null);
    };
  }, [enabled, idleSeconds, warningSeconds]);

  return { secondsLeft, keepAlive };
}
