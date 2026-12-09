// REST API under /api. JSON in, JSON out. Errors are { error, message }.
import { addToCart, removeFromCart, updateCartItem } from './cart.js';
import { canViewOrder, placeOrder, validateShipping } from './checkout.js';
import {
  cartItems,
  clearCart,
  createUser,
  findOrder,
  findProduct,
  findUserByEmail,
  findUserById,
  ordersForUser,
  searchProducts
} from './db.js';
import { HttpError, sendJson } from './http.js';
import { verifyPassword } from './passwords.js';
import { cartSummary } from './pricing.js';
import {
  createSignedInSession,
  currentSession,
  ensureSession,
  signOut
} from './sessions.js';

export const publicUser = user => ({
  id: user.id,
  email: user.email,
  firstName: user.firstName,
  lastName: user.lastName,
  phone: user.phone,
  address: user.address
});

export const publicOrder = order => {
  const { sessionId: _sessionId, userId: _userId, ...rest } = order;
  return rest;
};

const failWith = (res, result) =>
  sendJson(res, result.status, {
    error: result.code,
    message: result.message,
    ...(result.field ? { field: result.field } : {}),
    ...(result.errors ? { errors: result.errors } : {})
  });

function requireUser(db, req) {
  const session = currentSession(db, req);
  const user = session?.user_id ? findUserById(db, session.user_id) : undefined;
  if (!user) throw new HttpError(401, 'unauthorized', 'Sign in first');
  return { session, user };
}

function listProducts({ db, res, url }) {
  const q = url.searchParams;
  const all = searchProducts(db, {
    search: q.get('search') ?? '',
    category: q.get('category') ?? '',
    sort: q.get('sort') ?? '',
    dir: q.get('dir') ?? 'asc'
  });
  const pageSize = Math.min(Math.max(Number(q.get('pageSize')) || 20, 1), 100);
  const page = Math.max(Number(q.get('page')) || 1, 1);
  sendJson(res, 200, {
    items: all.slice((page - 1) * pageSize, page * pageSize),
    total: all.length,
    page,
    pageSize
  });
}

function getProduct({ db, res, params }) {
  const product = findProduct(db, params.id);
  if (!product)
    throw new HttpError(404, 'product_not_found', 'Product not found');
  sendJson(res, 200, product);
}

function register({ db, res, body }) {
  const email = String(body.email ?? '')
    .trim()
    .toLowerCase();
  const password = String(body.password ?? '');
  const firstName = String(body.firstName ?? '').trim();
  const lastName = String(body.lastName ?? '').trim();
  const errors = {
    ...(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && {
      email: 'Enter a valid email address'
    }),
    ...(password.length < 8 && { password: 'Use at least 8 characters' }),
    ...(!firstName && { firstName: 'Enter a first name' }),
    ...(!lastName && { lastName: 'Enter a last name' })
  };
  if (Object.keys(errors).length) {
    return failWith(res, {
      status: 400,
      code: 'invalid_user',
      message: 'Check the fields',
      errors
    });
  }
  if (findUserByEmail(db, email)) {
    throw new HttpError(
      409,
      'email_taken',
      'An account with this email already exists'
    );
  }
  const address = body.address ?? {};
  const user = createUser(db, {
    ...address,
    email,
    password,
    firstName,
    lastName,
    phone: body.phone
  });
  sendJson(res, 201, {
    token: createSignedInSession(db, user.id),
    user: publicUser(user)
  });
}

function login({ db, res, body }) {
  const user = findUserByEmail(db, String(body.email ?? '').trim());
  if (!user || !verifyPassword(String(body.password ?? ''), user.passwordHash)) {
    throw new HttpError(
      401,
      'invalid_credentials',
      'Email or password is incorrect'
    );
  }
  sendJson(res, 200, {
    token: createSignedInSession(db, user.id),
    user: publicUser(user)
  });
}

function me({ db, req, res }) {
  sendJson(res, 200, publicUser(requireUser(db, req).user));
}

function logout({ db, req, res }) {
  const session = currentSession(db, req);
  if (session) signOut(db, session.id);
  sendJson(res, 204);
}

function getCart({ db, req, res }) {
  const session = currentSession(db, req);
  sendJson(res, 200, cartSummary(session ? cartItems(db, session.id) : []));
}

function cartResponse(db, res, sessionId, status, result) {
  if (!result.ok) return failWith(res, result);
  sendJson(res, status, cartSummary(cartItems(db, sessionId)));
}

function addCartItem({ db, req, res, body }) {
  const { id } = ensureSession(db, req, res);
  cartResponse(
    db,
    res,
    id,
    201,
    addToCart(db, id, body.productId, body.quantity)
  );
}

function patchCartItem({ db, req, res, body, params }) {
  const { id } = ensureSession(db, req, res);
  cartResponse(
    db,
    res,
    id,
    200,
    updateCartItem(db, id, params.productId, body.quantity)
  );
}

function deleteCartItem({ db, req, res, params }) {
  const { id } = ensureSession(db, req, res);
  cartResponse(db, res, id, 200, removeFromCart(db, id, params.productId));
}

function emptyCart({ db, req, res }) {
  const session = currentSession(db, req);
  if (session) clearCart(db, session.id);
  sendJson(res, 204);
}

function createOrder({ db, req, res, body }) {
  const session = ensureSession(db, req, res);
  const user = session.user_id ? findUserById(db, session.user_id) : undefined;
  const shipping = validateShipping({
    ...(user && { email: user.email }),
    ...(body.shippingAddress ?? {}),
    ...(body.email && { email: body.email }),
    shippingMethod: body.shippingMethod
  });
  if (!shipping.ok) {
    return failWith(res, {
      status: 422,
      code: 'invalid_shipping',
      message: 'Check the shipping details',
      errors: shipping.errors
    });
  }
  const result = placeOrder(db, session, shipping.value, body.payment ?? {});
  if (!result.ok) return failWith(res, result);
  sendJson(res, 201, publicOrder(result.order));
}

function listOrders({ db, req, res }) {
  const { user } = requireUser(db, req);
  sendJson(res, 200, ordersForUser(db, user.id).map(publicOrder));
}

function getOrder({ db, req, res, params }) {
  const order = findOrder(db, params.number);
  if (!canViewOrder(order, currentSession(db, req))) {
    throw new HttpError(404, 'order_not_found', 'Order not found');
  }
  sendJson(res, 200, publicOrder(order));
}

export const API_ROUTES = Object.freeze([
  ['GET', /^\/api\/health$/, ({ res }) => sendJson(res, 200, { status: 'ok' })],
  ['GET', /^\/api\/products$/, listProducts],
  ['GET', /^\/api\/products\/(?<id>[\w-]+)$/, getProduct],
  ['POST', /^\/api\/auth\/register$/, register],
  ['POST', /^\/api\/auth\/login$/, login],
  ['GET', /^\/api\/auth\/me$/, me],
  ['POST', /^\/api\/auth\/logout$/, logout],
  ['GET', /^\/api\/cart$/, getCart],
  ['DELETE', /^\/api\/cart$/, emptyCart],
  ['POST', /^\/api\/cart\/items$/, addCartItem],
  ['PATCH', /^\/api\/cart\/items\/(?<productId>[\w-]+)$/, patchCartItem],
  ['DELETE', /^\/api\/cart\/items\/(?<productId>[\w-]+)$/, deleteCartItem],
  ['POST', /^\/api\/orders$/, createOrder],
  ['GET', /^\/api\/orders$/, listOrders],
  ['GET', /^\/api\/orders\/(?<number>DS-\d+)$/, getOrder]
]);
