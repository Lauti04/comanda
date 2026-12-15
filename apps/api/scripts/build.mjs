// Empaqueta la API en un solo archivo para producción. El paquete compartido es TypeScript sin
// compilar, así que se incluye adentro; las dependencias de npm quedan afuera.
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const path = (relative) => fileURLToPath(new URL(relative, import.meta.url));

await build({
  entryPoints: [path('../src/server.ts'), path('../src/seed/cli.ts')],
  entryNames: '[name]',
  outdir: path('../dist'),
  bundle: true,
  platform: 'node',
  target: 'node22',
  format: 'esm',
  sourcemap: true,
  packages: 'external',
  alias: { '@comanda/shared': path('../../../packages/shared/src/index.ts') },
  logLevel: 'info',
});
