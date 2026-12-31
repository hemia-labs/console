import {
  ForbiddenException,
  INestApplication,
  UnauthorizedException,
  ValidationPipe,
} from '@nestjs/common';
import { TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { createIdentityAccessE2eTestingModule } from './utils/create-identity-access-e2e-testing-module';
import { HemiaIdAdminClient } from '../../../apps/api/src/integrations/hemia-id/hemia-id-admin.client';

describe('UsersController (e2e)', () => {
  let app: INestApplication<App>;
  let hemiaIdAdminClient: { requestService: jest.Mock };

  const userId = '2df6e282-1517-48ff-9441-8cf80e65399f';
  const auth = {
    authorization: 'Bearer access-token',
    cookie: 'access_token=cookie-token',
  };

  beforeEach(async () => {
    hemiaIdAdminClient = {
      requestService: jest
        .fn()
        .mockResolvedValue({ id: userId, email: 'ana@example.com' }),
    };

    const moduleFixture: TestingModule =
      await createIdentityAccessE2eTestingModule()
        .overrideProvider(HemiaIdAdminClient)
        .useValue(hemiaIdAdminClient)
        .compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, transform: true }),
    );
    await app.listen(0, '127.0.0.1');
  });

  afterEach(async () => {
    await app.close();
  });

  it('GET /identity-access/users proxies auth and query to Hemia ID', async () => {
    hemiaIdAdminClient.requestService.mockResolvedValueOnce([{ id: userId }]);

    await request(app.getHttpServer())
      .get('/identity-access/users')
      .query({ search: 'ana', status: 'active', page: '1', limit: '20' })
      .set('Authorization', auth.authorization)
      .set('Cookie', auth.cookie)
      .expect(200)
      .expect([{ id: userId }]);

    expect(hemiaIdAdminClient.requestService).toHaveBeenCalledWith({
      method: 'GET',
      path: '/users',
      query: { search: 'ana', status: 'active', page: '1', limit: '20' },
      auth,
    });
  });

  it('GET /identity-access/users/:id proxies to Hemia ID', async () => {
    await request(app.getHttpServer())
      .get(`/identity-access/users/${userId}`)
      .set('Authorization', auth.authorization)
      .set('Cookie', auth.cookie)
      .expect(200)
      .expect({ id: userId, email: 'ana@example.com' });

    expect(hemiaIdAdminClient.requestService).toHaveBeenCalledWith({
      method: 'GET',
      path: `/users/${userId}`,
      auth,
    });
  });

  it('GET /identity-access/users/:id/details proxies to Hemia ID', async () => {
    const details = {
      externalAccounts: [{ provider: 'google' }],
      sessions: [{ id: 'session-id' }],
      consents: [{ clientId: 'console' }],
      events: [{ type: 'auth.login_succeeded' }],
    };
    hemiaIdAdminClient.requestService.mockResolvedValueOnce(details);

    await request(app.getHttpServer())
      .get(`/identity-access/users/${userId}/details`)
      .set('Authorization', auth.authorization)
      .set('Cookie', auth.cookie)
      .expect(200)
      .expect(details);

    expect(hemiaIdAdminClient.requestService).toHaveBeenCalledWith({
      method: 'GET',
      path: `/users/${userId}/details`,
      auth,
    });
  });

  it('GET /identity-access/users/:id/sessions/:sessionId proxies to Hemia ID', async () => {
    const sessionId = '7f5a2f1e-73d7-4d9f-8f3a-1e6e6a1b2c3d';
    const detail = {
      session: { id: sessionId, isActive: true },
      oauthTokens: [{ clientId: 'console' }],
      authorizationCodes: [],
      refreshTokens: [],
    };
    hemiaIdAdminClient.requestService.mockResolvedValueOnce(detail);

    await request(app.getHttpServer())
      .get(`/identity-access/users/${userId}/sessions/${sessionId}`)
      .set('Authorization', auth.authorization)
      .set('Cookie', auth.cookie)
      .expect(200)
      .expect(detail);

    expect(hemiaIdAdminClient.requestService).toHaveBeenCalledWith({
      method: 'GET',
      path: `/users/${userId}/sessions/${sessionId}`,
      auth,
    });
  });

  it('POST /identity-access/users validates and proxies body', async () => {
    const body = {
      email: 'ana@example.com',
      password: 'secret',
      name: 'Ana',
      status: 'active',
      tenantId: 'must-be-stripped',
    };

    await request(app.getHttpServer())
      .post('/identity-access/users')
      .set('Authorization', auth.authorization)
      .set('Cookie', auth.cookie)
      .send(body)
      .expect(201)
      .expect({ id: userId, email: 'ana@example.com' });

    expect(hemiaIdAdminClient.requestService).toHaveBeenCalledWith({
      method: 'POST',
      path: '/users',
      body: {
        email: 'ana@example.com',
        password: 'secret',
        name: 'Ana',
        status: 'active',
      },
      auth,
    });
  });

  it('POST /identity-access/users rejects missing required body', async () => {
    await request(app.getHttpServer())
      .post('/identity-access/users')
      .send({ name: 'Ana' })
      .expect(400);
  });

  it('PATCH /identity-access/users/:id proxies body', async () => {
    const body = {
      name: 'Ana Updated',
      status: 'inactive',
    };

    await request(app.getHttpServer())
      .patch(`/identity-access/users/${userId}`)
      .set('Authorization', auth.authorization)
      .set('Cookie', auth.cookie)
      .send(body)
      .expect(200)
      .expect({ id: userId, email: 'ana@example.com' });

    expect(hemiaIdAdminClient.requestService).toHaveBeenCalledWith({
      method: 'PATCH',
      path: `/users/${userId}`,
      body,
      auth,
    });
  });

  it('PATCH /identity-access/users/:id/status rejects invalid status', async () => {
    await request(app.getHttpServer())
      .patch(`/identity-access/users/${userId}/status`)
      .send({ status: 'paused' })
      .expect(400);
  });

  it('PATCH /identity-access/users/:id/lock proxies without body', async () => {
    await request(app.getHttpServer())
      .patch(`/identity-access/users/${userId}/lock`)
      .set('Authorization', auth.authorization)
      .set('Cookie', auth.cookie)
      .send({ ignored: true })
      .expect(200)
      .expect({ id: userId, email: 'ana@example.com' });

    expect(hemiaIdAdminClient.requestService).toHaveBeenCalledWith({
      method: 'PATCH',
      path: `/users/${userId}/lock`,
      auth,
    });
  });

  it('PATCH /identity-access/users/:id/unlock proxies without body', async () => {
    await request(app.getHttpServer())
      .patch(`/identity-access/users/${userId}/unlock`)
      .set('Authorization', auth.authorization)
      .set('Cookie', auth.cookie)
      .send({ ignored: true })
      .expect(200)
      .expect({ id: userId, email: 'ana@example.com' });

    expect(hemiaIdAdminClient.requestService).toHaveBeenCalledWith({
      method: 'PATCH',
      path: `/users/${userId}/unlock`,
      auth,
    });
  });

  it('DELETE /identity-access/users/:id proxies to Hemia ID', async () => {
    hemiaIdAdminClient.requestService.mockResolvedValueOnce(undefined);

    await request(app.getHttpServer())
      .delete(`/identity-access/users/${userId}`)
      .set('Authorization', auth.authorization)
      .set('Cookie', auth.cookie)
      .expect(200)
      .expect('');

    expect(hemiaIdAdminClient.requestService).toHaveBeenCalledWith({
      method: 'DELETE',
      path: `/users/${userId}`,
      auth,
    });
  });

  it.each([
    [new UnauthorizedException('Missing auth'), 401],
    [new ForbiddenException('Forbidden'), 403],
  ])('returns Hemia ID auth error %p', async (exception, statusCode) => {
    hemiaIdAdminClient.requestService.mockRejectedValueOnce(exception);

    await request(app.getHttpServer())
      .get('/identity-access/users')
      .set('Authorization', auth.authorization)
      .expect(statusCode);
  });
});
