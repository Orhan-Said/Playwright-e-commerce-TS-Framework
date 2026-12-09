import test, { expect } from '@helpers/BaseTest';
import type { ApiError, Cart } from '@helpers/ApiHelpers/shopTypes';
import { PRODUCTS } from '@testdata/Products';

const { trailRunner, knitRunning, wovenSandals, toteBag } = PRODUCTS;

test.describe('Cart API', () => {
  test('a new client has an empty cart', async ({ rest }) => {
    const res = await rest.get<Cart>('/api/cart');
    expect(res.body).toEqual({ items: [], itemCount: 0, subtotalCents: 0 });
  });

  test('adds, updates and removes lines, keeping totals right', async ({
    rest
  }) => {
    const added = await rest.post<Cart>('/api/cart/items', {
      productId: trailRunner.id,
      quantity: 2
    });
    expect(added.status).toBe(201);
    await rest.post('/api/cart/items', { productId: toteBag.id, quantity: 1 });

    const updated = await rest.patch<Cart>(`/api/cart/items/${trailRunner.id}`, {
      quantity: 3
    });
    expect(updated.status).toBe(200);
    expect(updated.body.itemCount).toBe(4);
    expect(updated.body.subtotalCents).toBe(3 * 8900 + 2500);

    const removed = await rest.delete<Cart>(`/api/cart/items/${toteBag.id}`);
    expect(removed.body.items.map(i => i.name)).toEqual([trailRunner.name]);
    expect(removed.body.subtotalCents).toBe(26700);
  });

  test('adding the same product twice adds up the quantity', async ({ rest }) => {
    await rest.post('/api/cart/items', { productId: toteBag.id, quantity: 1 });
    const res = await rest.post<Cart>('/api/cart/items', {
      productId: toteBag.id,
      quantity: 2
    });
    expect(res.body.items).toHaveLength(1);
    expect(res.body.items[0].quantity).toBe(3);
  });

  for (const quantity of [0, -1, 1.5, 100, 'two']) {
    test(`rejects quantity ${JSON.stringify(quantity)} with 400`, async ({
      rest
    }) => {
      const res = await rest.post<ApiError>('/api/cart/items', {
        productId: trailRunner.id,
        quantity
      });
      expect(res.status).toBe(400);
      expect(res.body.error).toBe('invalid_quantity');
    });
  }

  test('rejects more than the stock with 409, counting what is already in the cart', async ({
    rest
  }) => {
    await rest.post('/api/cart/items', {
      productId: knitRunning.id,
      quantity: 2
    });
    const res = await rest.post<ApiError>('/api/cart/items', {
      productId: knitRunning.id,
      quantity: 2
    });
    expect(res.status).toBe(409);
    expect(res.body).toEqual({
      error: 'insufficient_stock',
      message: 'Only 3 left in stock'
    });
    expect((await rest.get<Cart>('/api/cart')).body.items[0].quantity).toBe(2);
  });

  test('rejects an out-of-stock product with 409', async ({ rest }) => {
    const res = await rest.post<ApiError>('/api/cart/items', {
      productId: wovenSandals.id,
      quantity: 1
    });
    expect(res.status).toBe(409);
    expect(res.body.error).toBe('out_of_stock');
  });

  test('unknown products and lines not in the cart are 404', async ({ rest }) => {
    const unknown = await rest.post<ApiError>('/api/cart/items', {
      productId: 999,
      quantity: 1
    });
    expect(unknown.status).toBe(404);
    const notInCart = await rest.delete<ApiError>(
      `/api/cart/items/${trailRunner.id}`
    );
    expect(notInCart.status).toBe(404);
    expect(notInCart.body.error).toBe('not_in_cart');
  });

  test('two clients do not share a cart', async ({
    rest,
    playwright,
    baseURL
  }) => {
    await rest.post('/api/cart/items', { productId: toteBag.id, quantity: 1 });
    const other = await playwright.request.newContext({ baseURL });
    try {
      const res = await other.get('/api/cart');
      expect(((await res.json()) as Cart).itemCount).toBe(0);
    } finally {
      await other.dispose();
    }
  });
});
