import { describe, expect, it } from 'vitest';
import en from '../en.json';
import es from '../es.json';

/** Lista todas las claves anidadas: { a: { b: 'x' } } → ['a.b']. */
function keys(obj: object, prefix = ''): string[] {
  return Object.entries(obj).flatMap(([key, value]) =>
    typeof value === 'object' && value !== null
      ? keys(value as object, `${prefix}${key}.`)
      : [`${prefix}${key}`],
  );
}

describe('traducciones', () => {
  it('español e inglés tienen exactamente las mismas claves', () => {
    expect(keys(en).sort()).toEqual(keys(es).sort());
  });

  it('no hay textos vacíos', () => {
    for (const [name, dict] of Object.entries({ es, en })) {
      const empty = keys(dict).filter((k) => {
        const value = k.split('.').reduce<unknown>((o, part) => (o as never)[part], dict);
        return typeof value !== 'string' || value.trim() === '';
      });
      expect(empty, name).toEqual([]);
    }
  });
});
