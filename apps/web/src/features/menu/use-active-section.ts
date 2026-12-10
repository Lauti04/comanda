import { useEffect, useState } from 'react';

/**
 * Qué sección de la carta está a la vista (scrollspy), para resaltar su categoría.
 * Usa IntersectionObserver: el navegador avisa cuando una sección cruza la franja
 * superior de la pantalla, sin escuchar cada evento de scroll.
 */
export function useActiveSection(ids: string[]): [string | null, (id: string) => void] {
  const [active, setActive] = useState<string | null>(ids[0] ?? null);
  const key = ids.join(',');

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting);
        if (visible[0]) setActive(visible[0].target.getAttribute('data-category-id'));
      },
      { rootMargin: '-35% 0px -60% 0px' },
    );
    for (const id of key.split(',')) {
      const el = document.querySelector(`[data-category-id="${id}"]`);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, [key]);

  return [active, setActive];
}
