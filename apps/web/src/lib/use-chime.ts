import { useCallback, useEffect, useRef, useState } from 'react';

/** Dos notas cortas generadas con Web Audio: no hace falta ningún archivo de sonido. */
function playChime(context: AudioContext) {
  [880, 1174.66].forEach((frequency, index) => {
    const start = context.currentTime + index * 0.18;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.4, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.4);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(start);
    oscillator.stop(start + 0.45);
  });
}

/**
 * Aviso sonoro (pedido nuevo en cocina, pedido listo en la pantalla de retiro).
 * `screen` separa la preferencia de cada pantalla. Los navegadores bloquean el audio hasta que alguien toca la
 * página, así que `blocked` avisa a la pantalla para que lo pida, y el primer toque lo activa.
 */
export function useChime(screen: 'kitchen' | 'board') {
  const storageKey = `comanda.${screen}.sound`;
  const context = useRef<AudioContext | null>(null);
  const [enabled, setEnabled] = useState(() => localStorage.getItem(storageKey) !== 'off');
  const [blocked, setBlocked] = useState(false);

  useEffect(() => {
    if (typeof AudioContext === 'undefined') return;
    const audio = new AudioContext();
    context.current = audio;
    const sync = () => setBlocked(audio.state === 'suspended');
    const unlock = () => void audio.resume();
    sync();
    audio.addEventListener('statechange', sync);
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);
    return () => {
      audio.removeEventListener('statechange', sync);
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
      context.current = null;
      void audio.close();
    };
  }, []);

  const play = useCallback(() => {
    if (enabled && context.current?.state === 'running') playChime(context.current);
  }, [enabled]);

  const toggle = () => {
    localStorage.setItem(storageKey, enabled ? 'off' : 'on');
    setEnabled(!enabled);
  };

  return { enabled, blocked: enabled && blocked, toggle, play };
}
