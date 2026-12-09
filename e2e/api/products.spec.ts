import test, { expect } from '@helpers/BaseTest';
import type {
  ApiError,
  Product,
  ProductPage
} from '@helpers/ApiHelpers/shopTypes';
import { PRODUCTS, SHOES_BY_DEFAULT_ORDER } from '@testdata/Products';

test.describe('Products API', () => {
  test('search returns every matching product, paged', async ({ rest }) => {
    const first = await rest.get<ProductPage>('/api/products', {
      search: 'shoes',
      pageSize: 4
    });
    expect(first.status).toBe(200);
    expect(first.body.total).toBe(6);
    expect(first.body.items.map(p => p.name)).toEqual(
      SHOES_BY_DEFAULT_ORDER.slice(0, 4)
    );

    const second = await rest.get<ProductPage>('/api/products', {
      search: 'shoes',
      pageSize: 4,
      page: 2
    });
    expect(second.body.items.map(p => p.name)).toEqual(
      SHOES_BY_DEFAULT_ORDER.slice(4)
    );
  });

  test('sorts by price in both directions', async ({ rest }) => {
    const asc = await rest.get<ProductPage>('/api/products', {
      search: 'shoes',
      sort: 'price'
    });
    const prices = asc.body.items.map(p => p.priceCents);
    expect(prices).toEqual([5400, 6400, 7400, 8900, 9900, 12900]);

    const desc = await rest.get<ProductPage>('/api/products', {
      search: 'shoes',
      sort: 'price',
      dir: 'desc'
    });
    expect(desc.body.items.map(p => p.priceCents)).toEqual([...prices].reverse());
  });

  test('filters by category', async ({ rest }) => {
    const res = await rest.get<ProductPage>('/api/products', {
      category: 'accessories'
    });
    expect(res.body.items.map(p => p.name)).toEqual([
      'Canvas Tote Bag',
      'Wool Beanie'
    ]);
  });

  test('gets one product by slug or id', async ({ rest }) => {
    const bySlug = await rest.get<Product>(
      `/api/products/${PRODUCTS.knitRunning.slug}`
    );
    expect(bySlug.status).toBe(200);
    expect(bySlug.body).toMatchObject({
      id: PRODUCTS.knitRunning.id,
      name: PRODUCTS.knitRunning.name,
      priceCents: PRODUCTS.knitRunning.priceCents,
      stock: PRODUCTS.knitRunning.stock
    });
    const byId = await rest.get<Product>(
      `/api/products/${PRODUCTS.knitRunning.id}`
    );
    expect(byId.body.slug).toBe(PRODUCTS.knitRunning.slug);
  });

  test('an unknown product is a 404 with an error code', async ({ rest }) => {
    const res = await rest.get<ApiError>('/api/products/no-such-thing');
    expect(res.status).toBe(404);
    expect(res.body.error).toBe('product_not_found');
  });
});
