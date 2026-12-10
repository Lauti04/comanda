import jwt from 'jsonwebtoken';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { SESSION_COOKIE } from '../services/auth.js';
import { createUser, loginAs, TEST_PASSWORD } from './factories.js';

const app = createApp();

describe('POST /api/auth/login', () => {
  it('inicia sesión con una cookie httpOnly y devuelve el usuario sin el hash', async () => {
    await createUser('kitchen', 'cocina@test.local');

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: ' Cocina@Test.local ', password: TEST_PASSWORD });

    expect(res.status).toBe(200);
    expect(res.body.user).toEqual({
      id: expect.any(String),
      email: 'cocina@test.local',
      role: 'kitchen',
    });
    expect(JSON.stringify(res.body)).not.toContain('passwordHash');
    const cookie = res.get('Set-Cookie')![0]!;
    expect(cookie).toContain(`${SESSION_COOKIE}=`);
    expect(cookie).toContain('HttpOnly');
    expect(cookie).toContain('SameSite=Strict');
  });

  it('responde igual si el email no existe o la contraseña es incorrecta', async () => {
    await createUser('admin', 'admin@test.local');

    const wrongPassword = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@test.local', password: 'otra-clave-123' });
    const unknownEmail = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nadie@test.local', password: TEST_PASSWORD });

    expect(wrongPassword.status).toBe(401);
    expect(unknownEmail.status).toBe(401);
    expect(wrongPassword.body).toEqual(unknownEmail.body);
    expect(wrongPassword.get('Set-Cookie')).toBeUndefined();
  });

  it('valida el formato antes de buscar al usuario', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'no-es-email' });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('frena los intentos fallidos repetidos', async () => {
    const limited = createApp({ maxLoginAttempts: 2 });
    const attempt = () =>
      request(limited)
        .post('/api/auth/login')
        .send({ email: 'x@test.local', password: 'incorrecta-1' });

    await attempt();
    await attempt();
    const third = await attempt();

    expect(third.status).toBe(429);
  });
});

describe('sesión', () => {
  it('/me devuelve el usuario con sesión, y 401 sin ella', async () => {
    const cookie = await loginAs(app, 'admin');

    const me = await request(app).get('/api/auth/me').set('Cookie', cookie);
    const anonymous = await request(app).get('/api/auth/me');

    expect(me.status).toBe(200);
    expect(me.body.user.role).toBe('admin');
    expect(anonymous.status).toBe(401);
    expect(anonymous.body.error.code).toBe('UNAUTHENTICATED');
  });

  it('rechaza un token firmado con otro secreto', async () => {
    const forged = jwt.sign({ sub: 'x', email: 'x@x.x', role: 'admin' }, 'otro-secreto'.repeat(4));

    const res = await request(app).get('/api/auth/me').set('Cookie', `${SESSION_COOKIE}=${forged}`);

    expect(res.status).toBe(401);
  });

  it('logout borra la cookie', async () => {
    const res = await request(app).post('/api/auth/logout');

    expect(res.status).toBe(204);
    expect(res.get('Set-Cookie')![0]).toMatch(new RegExp(`${SESSION_COOKIE}=;`));
  });
});
