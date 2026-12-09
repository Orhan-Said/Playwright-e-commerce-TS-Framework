// Demo Shop: a small local shop for the test suite to run against.
// Start with `npm run shop`. Port: SHOP_PORT (default 3917).
// Database file: SHOP_DB_PATH (default demo-shop/.data/shop.db), reset on start.
import { createServer } from 'node:http';
import { resolve } from 'node:path';
import { API_ROUTES } from './src/api.js';
import { openDatabase } from './src/db.js';
import { handleGraphql } from './src/graphql.js';
import { HttpError, readBody, sendJson } from './src/http.js';
import { PAGE_ROUTES, notFound } from './src/pages.js';

const ROUTES = Object.freeze([
  ...API_ROUTES,
  ['POST', /^\/graphql$/, handleGraphql],
  ...PAGE_ROUTES
]);

function match(method, pathname) {
  for (const [routeMethod, pattern, handler] of ROUTES) {
    const found = pattern.exec(pathname);
    if (found && routeMethod === method)
      return { handler, params: { ...found.groups } };
  }
  return undefined;
}

export function createShop(db) {
  return createServer(async (req, res) => {
    const url = new URL(req.url ?? '/', 'http://localhost');
    const isApi = url.pathname.startsWith('/api/') || url.pathname === '/graphql';
    try {
      const route = match(req.method ?? 'GET', url.pathname);
      const body = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method ?? '')
        ? await readBody(req)
        : {};
      const ctx = { db, req, res, url, body, params: route?.params ?? {} };
      if (route) return await route.handler(ctx);
      if (isApi)
        return sendJson(res, 404, {
          error: 'not_found',
          message: 'No such endpoint'
        });
      return notFound(ctx);
    } catch (error) {
      if (error instanceof HttpError) {
        return sendJson(res, error.status, {
          error: error.code,
          message: error.message
        });
      }
      console.error(error);
      if (!res.headersSent)
        sendJson(res, 500, {
          error: 'server_error',
          message: 'Something went wrong'
        });
    }
  });
}

const port = Number(process.env.SHOP_PORT ?? 3917);
const dbPath = resolve(process.env.SHOP_DB_PATH ?? 'demo-shop/.data/shop.db');
const host = process.env.SHOP_HOST ?? '127.0.0.1';

createShop(openDatabase(dbPath)).listen(port, host, () => {
  console.log(`Demo Shop on http://${host}:${port} (database ${dbPath})`);
});
