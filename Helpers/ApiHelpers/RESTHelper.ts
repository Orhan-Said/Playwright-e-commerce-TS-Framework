// A REST client on one Playwright APIRequestContext. Every call reuses that
// context (its connection, base URL and cookies); no browser is started.
// In tests, build it from the `request` fixture: new RestClient(request).
import type { APIRequestContext, APIResponse } from '@playwright/test';

export interface RestResponse<T> {
  readonly status: number;
  readonly ok: boolean;
  readonly body: T;
  readonly headers: Readonly<Record<string, string>>;
}

type Query = Readonly<Record<string, string | number | boolean>>;
type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

async function toRestResponse<T>(
  response: APIResponse
): Promise<RestResponse<T>> {
  const headers = response.headers();
  const text = await response.text();
  const isJson = (headers['content-type'] ?? '').includes('application/json');
  return {
    status: response.status(),
    ok: response.ok(),
    body: (isJson && text ? JSON.parse(text) : text) as T,
    headers
  };
}

export class RestClient {
  constructor(
    private readonly request: APIRequestContext,
    private readonly token?: string
  ) {}

  /** A client that sends `Authorization: Bearer <token>` on every call. */
  withToken(token: string): RestClient {
    return new RestClient(this.request, token);
  }

  get<T>(path: string, params?: Query): Promise<RestResponse<T>> {
    return this.send<T>('GET', path, { params });
  }

  post<T>(path: string, data?: unknown): Promise<RestResponse<T>> {
    return this.send<T>('POST', path, { data });
  }

  put<T>(path: string, data?: unknown): Promise<RestResponse<T>> {
    return this.send<T>('PUT', path, { data });
  }

  patch<T>(path: string, data?: unknown): Promise<RestResponse<T>> {
    return this.send<T>('PATCH', path, { data });
  }

  delete<T>(path: string, data?: unknown): Promise<RestResponse<T>> {
    return this.send<T>('DELETE', path, { data });
  }

  private async send<T>(
    method: Method,
    path: string,
    options: { params?: Query; data?: unknown }
  ): Promise<RestResponse<T>> {
    const response = await this.request.fetch(path, {
      method,
      params: options.params,
      data: options.data,
      headers: this.token ? { Authorization: `Bearer ${this.token}` } : undefined
    });
    return toRestResponse<T>(response);
  }
}
