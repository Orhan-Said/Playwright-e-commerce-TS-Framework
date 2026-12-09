import test, { expect } from '@helpers/BaseTest';
import { GraphQLRequestError } from '@helpers/ApiHelpers/GraphQLHelper';
import { PRODUCTS } from '@testdata/Products';

interface ProductsData {
  products: { name: string; priceCents: number; inStock: boolean }[];
}

test.describe('GraphQL API', () => {
  test('lists products with a search variable', async ({ graphql }) => {
    const data = await graphql.query<ProductsData>(
      'query ($q: String) { products(search: $q) { name priceCents inStock } }',
      { q: 'sandals' }
    );
    expect(data.products).toEqual([
      { name: 'Woven Sandals', priceCents: 4500, inStock: false }
    ]);
  });

  test('gets one product, and null for an unknown slug', async ({ graphql }) => {
    const data = await graphql.query<{
      a: { name: string; stock: number };
      b: null;
    }>(
      `{ a: product(slug: "${PRODUCTS.knitRunning.slug}") { name stock }
         b: product(slug: "missing") { name } }`
    );
    expect(data).toEqual({
      a: { name: PRODUCTS.knitRunning.name, stock: 3 },
      b: null
    });
  });

  test('addToCart mutates the same cart the REST API reads', async ({
    graphql,
    rest
  }) => {
    const data = await graphql.query<{
      addToCart: { itemCount: number; subtotalCents: number };
    }>(
      'mutation ($id: ID!) { addToCart(productId: $id, quantity: 2) { itemCount subtotalCents } }',
      { id: String(PRODUCTS.toteBag.id) }
    );
    expect(data.addToCart).toEqual({ itemCount: 2, subtotalCents: 5000 });
    const cart = await rest.get<{ itemCount: number }>('/api/cart');
    expect(cart.body.itemCount).toBe(2);
  });

  test('me is null without a token and the shopper with one', async ({
    graphql,
    shopper
  }) => {
    const query = '{ me { email firstName orders { number } } }';
    expect(await graphql.query<{ me: null }>(query)).toEqual({ me: null });
    const signedIn = await graphql
      .withToken(shopper.token)
      .query<{ me: unknown }>(query);
    expect(signedIn.me).toEqual({
      email: shopper.user.email,
      firstName: shopper.user.firstName,
      orders: []
    });
  });

  test('query() throws GraphQLRequestError on errors; execute() returns them', async ({
    graphql
  }) => {
    await expect(graphql.query('{ products { nope } }')).rejects.toThrow(
      GraphQLRequestError
    );
    const raw = await graphql.execute('{ products { nope } }');
    expect(raw.errors?.[0].message).toBe(
      'Cannot query field "nope" on type "Product". Did you mean "name"?'
    );

    const stock = await graphql.execute(
      'mutation { addToCart(productId: "7", quantity: 1) { itemCount } }'
    );
    expect(stock.errors?.[0].message).toBe('Woven Sandals is out of stock');
  });
});
