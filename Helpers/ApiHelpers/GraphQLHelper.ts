// A GraphQL client on one Playwright APIRequestContext, like RestClient.
import type { APIRequestContext } from '@playwright/test';

export interface GraphQLError {
  readonly message: string;
  readonly path?: readonly (string | number)[];
}

export interface GraphQLResult<T> {
  readonly data?: T | null;
  readonly errors?: readonly GraphQLError[];
}

/** Thrown by GraphQLClient.query when the response has errors. */
export class GraphQLRequestError extends Error {
  constructor(readonly errors: readonly GraphQLError[]) {
    super(errors.map(error => error.message).join('; '));
    this.name = 'GraphQLRequestError';
  }
}

export class GraphQLClient {
  constructor(
    private readonly request: APIRequestContext,
    private readonly endpoint = '/graphql',
    private readonly token?: string
  ) {}

  withToken(token: string): GraphQLClient {
    return new GraphQLClient(this.request, this.endpoint, token);
  }

  /** Sends the operation and returns the raw result, errors included. */
  async execute<T>(
    query: string,
    variables?: Readonly<Record<string, unknown>>
  ): Promise<GraphQLResult<T>> {
    const response = await this.request.post(this.endpoint, {
      data: { query, variables },
      headers: this.token ? { Authorization: `Bearer ${this.token}` } : undefined
    });
    if (!response.ok()) {
      throw new Error(
        `GraphQL HTTP ${response.status()}: ${await response.text()}`
      );
    }
    return (await response.json()) as GraphQLResult<T>;
  }

  /** Sends the operation and returns `data`. Throws GraphQLRequestError on errors. */
  async query<T>(
    query: string,
    variables?: Readonly<Record<string, unknown>>
  ): Promise<T> {
    const result = await this.execute<T>(query, variables);
    if (result.errors?.length) throw new GraphQLRequestError(result.errors);
    if (result.data == null) throw new Error('GraphQL response has no data');
    return result.data;
  }
}
