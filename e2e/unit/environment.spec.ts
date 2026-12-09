import { expect, test } from '@playwright/test';
import { resolveEnvironment } from '@helpers/environment';

test.describe('resolveEnvironment', () => {
  test('defaults to the local demo shop', () => {
    expect(resolveEnvironment({})).toEqual({
      name: 'local',
      baseURL: 'http://127.0.0.1:3917',
      startsLocalShop: true,
      shopPort: 3917
    });
  });

  test('builds test and prod hosts from DOMAIN', () => {
    expect(
      resolveEnvironment({ ENV: 'test', DOMAIN: 'shop.example' }).baseURL
    ).toBe('https://test.shop.example');
    expect(
      resolveEnvironment({ ENV: 'prod', DOMAIN: 'shop.example' }).baseURL
    ).toBe('https://www.shop.example');
  });

  test('BASE_URL wins and stops the local shop from starting', () => {
    const env = resolveEnvironment({
      ENV: 'local',
      BASE_URL: 'http://localhost:9999'
    });
    expect(env.baseURL).toBe('http://localhost:9999');
    expect(env.startsLocalShop).toBe(false);
  });

  test('uses SHOP_PORT for the local shop', () => {
    expect(resolveEnvironment({ SHOP_PORT: '4000' }).baseURL).toBe(
      'http://127.0.0.1:4000'
    );
  });

  test('rejects an unknown ENV and a missing DOMAIN', () => {
    expect(() => resolveEnvironment({ ENV: 'staging' })).toThrow(
      'ENV must be local, test or prod. Got "staging".'
    );
    expect(() => resolveEnvironment({ ENV: 'prod' })).toThrow(
      'ENV=prod needs DOMAIN'
    );
  });
});
