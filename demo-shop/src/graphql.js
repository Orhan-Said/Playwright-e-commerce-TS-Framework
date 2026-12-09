// A small GraphQL endpoint at POST /graphql, built on graphql-js.
// Auth works the same as REST: a Bearer token or the sid cookie.
import { buildSchema, graphql } from 'graphql';
import { addToCart } from './cart.js';
import {
  cartItems,
  findProduct,
  findUserById,
  ordersForUser,
  searchProducts
} from './db.js';
import { HttpError, sendJson } from './http.js';
import { cartSummary } from './pricing.js';
import { currentSession, ensureSession } from './sessions.js';

const schema = buildSchema(`
  type Product {
    id: ID!
    slug: String!
    name: String!
    category: String!
    description: String!
    priceCents: Int!
    stock: Int!
    inStock: Boolean!
  }
  type CartItem {
    productId: ID!
    name: String!
    quantity: Int!
    unitPriceCents: Int!
    lineTotalCents: Int!
  }
  type Cart {
    items: [CartItem!]!
    itemCount: Int!
    subtotalCents: Int!
  }
  type OrderItem {
    name: String!
    quantity: Int!
    unitPriceCents: Int!
  }
  type Order {
    number: String!
    email: String!
    status: String!
    totalCents: Int!
    items: [OrderItem!]!
  }
  type User {
    id: ID!
    email: String!
    firstName: String!
    lastName: String!
    orders: [Order!]!
  }
  type Query {
    products(search: String, category: String): [Product!]!
    product(slug: String!): Product
    cart: Cart!
    me: User
  }
  type Mutation {
    addToCart(productId: ID!, quantity: Int!): Cart!
  }
`);

const toGraphProduct = product =>
  product && { ...product, inStock: product.stock > 0 };

const rootValue = {
  products: ({ search = '', category = '' }, { db }) =>
    searchProducts(db, { search, category }).map(toGraphProduct),
  product: ({ slug }, { db }) => toGraphProduct(findProduct(db, slug)),
  cart: (_args, { db, req }) => {
    const session = currentSession(db, req);
    return cartSummary(session ? cartItems(db, session.id) : []);
  },
  me: (_args, { db, req }) => {
    const session = currentSession(db, req);
    const user = session?.user_id ? findUserById(db, session.user_id) : undefined;
    return user && { ...user, orders: () => ordersForUser(db, user.id) };
  },
  addToCart: ({ productId, quantity }, { db, req, res }) => {
    const session = ensureSession(db, req, res);
    const result = addToCart(db, session.id, productId, quantity);
    if (!result.ok) throw new Error(result.message);
    return cartSummary(cartItems(db, session.id));
  }
};

export async function handleGraphql({ db, req, res, body }) {
  if (typeof body.query !== 'string' || !body.query.trim()) {
    throw new HttpError(
      400,
      'missing_query',
      'Send a JSON body with a "query" string'
    );
  }
  const result = await graphql({
    schema,
    source: body.query,
    rootValue,
    contextValue: { db, req, res },
    variableValues: body.variables ?? undefined,
    operationName: body.operationName ?? undefined
  });
  sendJson(res, 200, result);
}
