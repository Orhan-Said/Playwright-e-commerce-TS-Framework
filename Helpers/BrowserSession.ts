// Hands an API session to the browser. The demo shop accepts its session id as
// a Bearer token and as the `sid` cookie, so a token from /api/auth/login signs
// the browser in without going through the login form.
import type { BrowserContext } from '@playwright/test';

export async function useApiSession(
  context: BrowserContext,
  baseURL: string,
  token: string
): Promise<void> {
  await context.addCookies([
    { name: 'sid', value: token, url: baseURL, httpOnly: true, sameSite: 'Lax' }
  ]);
}
