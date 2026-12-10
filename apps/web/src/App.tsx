import { APP_NAME } from '@comanda/shared';

export function App() {
  return (
    <main className="grid min-h-dvh place-items-center bg-stone-50 p-6 text-stone-900">
      <div className="text-center">
        <h1 className="text-4xl font-bold tracking-tight">{APP_NAME}</h1>
        <p className="mt-2 text-stone-600">Autopedido para restaurantes. En construcción.</p>
      </div>
    </main>
  );
}
