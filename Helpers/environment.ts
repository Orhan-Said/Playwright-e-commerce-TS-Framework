// Works out which shop the suite talks to. Read by playwright.config.ts.
//
//   ENV=local (default)  start demo-shop/ on SHOP_PORT and test it
//   ENV=test             https://test.<DOMAIN>
//   ENV=prod             https://www.<DOMAIN>
//   BASE_URL             overrides all of the above, and the local shop is not started

export type EnvironmentName = 'local' | 'test' | 'prod';

export interface Environment {
  readonly name: EnvironmentName;
  readonly baseURL: string;
  readonly startsLocalShop: boolean;
  readonly shopPort: number;
}

type EnvSource = Readonly<Record<string, string | undefined>>;

const HOST_PREFIX = { test: 'test', prod: 'www' } as const;
const DEFAULT_SHOP_PORT = 3917;

const isEnvironmentName = (value: string): value is EnvironmentName =>
  value === 'local' || value === 'test' || value === 'prod';

export function resolveEnvironment(env: EnvSource = process.env): Environment {
  const name = env.ENV?.trim() || 'local';
  if (!isEnvironmentName(name)) {
    throw new Error(`ENV must be local, test or prod. Got "${name}".`);
  }

  const shopPort = Number(env.SHOP_PORT?.trim() || DEFAULT_SHOP_PORT);
  if (!Number.isInteger(shopPort) || shopPort <= 0) {
    throw new Error(`SHOP_PORT must be a port number. Got "${env.SHOP_PORT}".`);
  }

  const explicitUrl = env.BASE_URL?.trim();
  if (explicitUrl)
    return { name, baseURL: explicitUrl, startsLocalShop: false, shopPort };

  if (name === 'local') {
    return {
      name,
      baseURL: `http://127.0.0.1:${shopPort}`,
      startsLocalShop: true,
      shopPort
    };
  }

  const domain = env.DOMAIN?.trim();
  if (!domain) {
    throw new Error(`ENV=${name} needs DOMAIN, for example DOMAIN=example.com.`);
  }
  return {
    name,
    baseURL: `https://${HOST_PREFIX[name]}.${domain}`,
    startsLocalShop: false,
    shopPort
  };
}
