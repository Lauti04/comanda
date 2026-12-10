import { vi } from 'vitest';

/** EventSource falso: los tests deciden cuándo "llega" un evento del servidor. */
export class FakeEventSource {
  static instances: FakeEventSource[] = [];
  private listeners = new Map<string, ((e: MessageEvent<string>) => void)[]>();
  closed = false;

  constructor(readonly url: string) {
    FakeEventSource.instances.push(this);
  }

  addEventListener(type: string, listener: (e: MessageEvent<string>) => void) {
    this.listeners.set(type, [...(this.listeners.get(type) ?? []), listener]);
  }

  close() {
    this.closed = true;
  }

  emit(type: string, data: unknown) {
    const event = new MessageEvent(type, { data: JSON.stringify(data) });
    this.listeners.get(type)?.forEach((listener) => listener(event));
  }

  /** Manda el evento a todas las conexiones abiertas. */
  static broadcast(type: string, data: unknown) {
    FakeEventSource.instances.filter((s) => !s.closed).forEach((s) => s.emit(type, data));
  }
}

export function installFakeEventSource() {
  FakeEventSource.instances = [];
  vi.stubGlobal('EventSource', FakeEventSource);
}
