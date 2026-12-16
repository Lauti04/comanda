import type { SessionUser } from '@comanda/shared';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { User } from '../models/index.js';
import { createUser, loginAs, TEST_PASSWORD } from './factories.js';

const app = createApp();
const NEW_PASSWORD = 'otra-clave-segura';

let cookie: string;
beforeEach(async () => {
  cookie = await loginAs(app, 'admin');
});

type Method = 'get' | 'post' | 'put' | 'delete';
const call = (method: Method, path: string, body?: object, as = cookie) =>
  request(app)[method](`/api${path}`).set('Cookie', as).send(body);
const me = async (as: string) => (await call('get', '/auth/me', undefined, as)).status;
const login = (email: string, password: string) =>
  request(app).post('/api/auth/login').send({ email, password });
const ownId = async () => String((await User.findOne({ email: 'admin@test.local' }))!._id);

describe('gestión del personal', () => {
  it('crea un usuario que puede entrar, sin devolver nunca el hash', async () => {
    const created = await call('post', '/admin/users', {
      email: ' Ana@Local.test ',
      password: NEW_PASSWORD,
      role: 'kitchen',
    });

    expect(created.status).toBe(201);
    expect(created.body).toEqual({
      id: expect.any(String),
      email: 'ana@local.test',
      role: 'kitchen',
    });
    expect((await login('ana@local.test', NEW_PASSWORD)).status).toBe(200);
    const list = (await call('get', '/admin/users')).body as SessionUser[];
    expect(list.map((u) => u.email)).toEqual(['admin@test.local', 'ana@local.test']);
    expect(JSON.stringify(list)).not.toContain('asswordHash');
  });

  it('rechaza emails repetidos y contraseñas cortas', async () => {
    const input = { email: 'admin@test.local', password: NEW_PASSWORD, role: 'admin' };

    const repeated = await call('post', '/admin/users', input);
    const short = await call('post', '/admin/users', {
      ...input,
      email: 'b@test.local',
      password: 'corta',
    });

    expect(repeated.status).toBe(409);
    expect(repeated.body.error.code).toBe('EMAIL_TAKEN');
    expect(short.status).toBe(400);
  });

  it('el rol de cocina no puede gestionar usuarios', async () => {
    const kitchen = await loginAs(app, 'kitchen');
    expect((await call('get', '/admin/users', undefined, kitchen)).status).toBe(403);
  });

  it('cambiar la contraseña o el rol cierra las sesiones abiertas en el momento', async () => {
    const kitchen = await loginAs(app, 'kitchen');
    const { _id } = (await User.findOne({ email: 'kitchen@test.local' }))!;
    expect(await me(kitchen)).toBe(200);

    const res = await call('put', `/admin/users/${String(_id)}`, {
      role: 'kitchen',
      password: NEW_PASSWORD,
    });

    expect(res.status).toBe(200);
    expect(await me(kitchen)).toBe(401);
    expect((await login('kitchen@test.local', TEST_PASSWORD)).status).toBe(401);
    expect((await login('kitchen@test.local', NEW_PASSWORD)).status).toBe(200);
  });

  it('borrar un usuario lo deja afuera en el momento', async () => {
    const kitchen = await loginAs(app, 'kitchen');
    const { _id } = (await User.findOne({ email: 'kitchen@test.local' }))!;

    expect((await call('delete', `/admin/users/${String(_id)}`)).status).toBe(204);
    expect(await me(kitchen)).toBe(401);
    expect((await call('delete', `/admin/users/${String(_id)}`)).status).toBe(404);
  });

  it('quien cambia su propia contraseña sigue adentro, pero no en otros dispositivos', async () => {
    const other = (await login('admin@test.local', TEST_PASSWORD)).get('Set-Cookie')![0]!;

    const res = await call('put', `/admin/users/${await ownId()}`, {
      role: 'admin',
      password: NEW_PASSWORD,
    });

    expect(await me(res.get('Set-Cookie')![0]!)).toBe(200);
    expect(await me(other.split(';')[0]!)).toBe(401);
  });

  it('nadie puede borrarse ni sacarse el rol de admin a sí mismo', async () => {
    await createUser('admin', 'otra@test.local');
    const path = `/admin/users/${await ownId()}`;

    const demote = await call('put', path, { role: 'kitchen' });
    const remove = await call('delete', path);

    expect([demote.status, remove.status]).toEqual([409, 409]);
    expect(demote.body.error.code).toBe('OWN_USER');
  });
});
