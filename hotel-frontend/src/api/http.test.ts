import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { setupServer } from 'msw/node';
import { http as route, HttpResponse } from 'msw';
import { http, tokenStore } from './http';

const server = setupServer();

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

const api = (path: string) => `*/api/v1${path}`;

describe('http client', () => {
  it('refreshes once for concurrent 401s and replays every request', async () => {
    tokenStore.set('expired', 'refresh-1');
    let refreshCalls = 0;

    server.use(
      route.post(api('/auth/refresh'), async () => {
        refreshCalls += 1;
        return HttpResponse.json({ accessToken: 'fresh', refreshToken: 'refresh-2' });
      }),
      route.get(api('/things/:id'), ({ request, params }) =>
        request.headers.get('Authorization') === 'Bearer fresh'
          ? HttpResponse.json({ id: params.id })
          : new HttpResponse(null, { status: 401 }),
      ),
    );

    const results = await Promise.all(['a', 'b', 'c'].map((id) => http.get(`/things/${id}`)));

    expect(results.map((r) => r.data.id)).toEqual(['a', 'b', 'c']);
    expect(refreshCalls).toBe(1);
    expect(tokenStore.get()).toBe('fresh');
    expect(tokenStore.getRefresh()).toBe('refresh-2');
  });

  it('clears the session and signals the app when the refresh token is rejected', async () => {
    tokenStore.set('expired', 'revoked');
    const onUnauthorized = vi.fn();
    window.addEventListener('hpms:unauthorized', onUnauthorized);

    server.use(
      route.post(api('/auth/refresh'), () => new HttpResponse(null, { status: 401 })),
      route.get(api('/me'), () => new HttpResponse(null, { status: 401 })),
    );

    await expect(http.get('/me')).rejects.toMatchObject({ status: 401 });
    expect(onUnauthorized).toHaveBeenCalledOnce();
    expect(tokenStore.get()).toBeNull();

    window.removeEventListener('hpms:unauthorized', onUnauthorized);
  });

  it('normalizes API errors to { status, code, details }', async () => {
    server.use(
      route.post(api('/reservations'), () =>
        HttpResponse.json({ code: 'validation_failed', details: { email: ['invalid'] } }, { status: 422 }),
      ),
    );

    await expect(http.post('/reservations', {})).rejects.toMatchObject({
      status: 422,
      code: 'validation_failed',
      details: { email: ['invalid'] },
    });
  });

  it('reports a network failure as network_error', async () => {
    server.use(route.get(api('/ping'), () => HttpResponse.error()));
    await expect(http.get('/ping')).rejects.toMatchObject({ status: 0, code: 'network_error' });
  });
});
