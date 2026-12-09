// HTML routes. Forms post, then redirect (post, redirect, get), so the pages
// work without JavaScript and every step has its own URL.
import { addToCart, removeFromCart, updateCartItem } from './cart.js';
import {
  canViewOrder,
  checkoutTotals,
  placeOrder,
  validateShipping
} from './checkout.js';
import {
  cartItems,
  findOrder,
  findProduct,
  findUserByEmail,
  findUserById,
  ordersForUser,
  searchProducts
} from './db.js';
import { redirect, sendHtml } from './http.js';
import { verifyPassword } from './passwords.js';
import { cartSummary } from './pricing.js';
import {
  ensureSession,
  readCheckout,
  saveCheckout,
  setFlash,
  signIn,
  signOut,
  takeFlash
} from './sessions.js';
import { accountPage, loginPage } from './views/account.js';
import { SITE_CSS, SITE_JS } from './views/assets.js';
import { cartPage } from './views/cart.js';
import {
  PAGE_SIZE,
  categoryName,
  homePage,
  listingPage,
  notFoundPage,
  productPage
} from './views/catalog.js';
import { orderPage, paymentPage, shippingPage } from './views/checkout.js';
import { layout } from './views/layout.js';

// Renders a page inside the layout, with the header's user and cart count.
function render({ db, req, res }, title, body, status = 200, options = {}) {
  const session = ensureSession(db, req, res);
  const user = session.user_id ? findUserById(db, session.user_id) : undefined;
  const cartCount = cartSummary(cartItems(db, session.id)).itemCount;
  const flash = options.flash ?? takeFlash(db, session);
  sendHtml(res, status, layout({ title, body, user, cartCount, flash }));
}

const sendAsset =
  type =>
  content =>
  ({ res }) => {
    res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-cache' });
    res.end(content);
  };

function home(ctx) {
  render(
    ctx,
    'Home',
    homePage({ products: searchProducts(ctx.db, {}).slice(0, 8) })
  );
}

function listing(ctx, { heading, title, trail, action, filter }) {
  const params = ctx.url.searchParams;
  const query = {
    q: params.get('q') ?? '',
    sort: params.get('sort') ?? '',
    dir: params.get('dir') ?? 'asc'
  };
  const all = searchProducts(ctx.db, {
    ...filter,
    sort: query.sort,
    dir: query.dir
  });
  const pages = Math.max(Math.ceil(all.length / PAGE_SIZE), 1);
  const page = Math.min(Math.max(Number(params.get('page')) || 1, 1), pages);
  const products = all.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  render(
    ctx,
    title,
    listingPage({
      heading,
      trail,
      action,
      query,
      products,
      total: all.length,
      page
    })
  );
}

function search(ctx) {
  const q = (ctx.url.searchParams.get('q') ?? '').trim();
  listing(ctx, {
    heading: `Search results for "${q}"`,
    title: `Search: ${q}`,
    trail: [{ label: 'Home', href: '/' }, { label: 'Search' }],
    action: '/search',
    filter: { search: q }
  });
}

function category(ctx) {
  const name = categoryName(ctx.params.slug);
  if (!name) return notFound(ctx);
  listing(ctx, {
    heading: name,
    title: name,
    trail: [{ label: 'Home', href: '/' }, { label: name }],
    action: `/category/${ctx.params.slug}`,
    filter: { category: ctx.params.slug }
  });
}

function product(ctx) {
  const found = findProduct(ctx.db, ctx.params.slug);
  if (!found || found.slug !== ctx.params.slug) return notFound(ctx);
  render(ctx, found.name, productPage({ product: found }));
}

function postAddToCart(ctx) {
  const { db, req, res, body } = ctx;
  const session = ensureSession(db, req, res);
  const result = addToCart(db, session.id, body.productId, body.quantity);
  const target = findProduct(db, body.productId);
  setFlash(
    db,
    session.id,
    result.ok
      ? {
          type: 'success',
          message: `Added to cart: ${result.product.name} (quantity ${body.quantity})`
        }
      : { type: 'error', message: result.message }
  );
  redirect(res, target ? `/product/${target.slug}` : '/');
}

function cart(ctx) {
  render(
    ctx,
    'Your cart',
    cartPage({
      cart: cartSummary(
        cartItems(ctx.db, ensureSession(ctx.db, ctx.req, ctx.res).id)
      )
    })
  );
}

function postCartChange(change, successMessage) {
  return ({ db, req, res, body }) => {
    const session = ensureSession(db, req, res);
    const result = change(db, session.id, body.productId, body.quantity);
    setFlash(
      db,
      session.id,
      result.ok
        ? { type: 'success', message: successMessage(result.product) }
        : { type: 'error', message: result.message }
    );
    redirect(res, '/cart');
  };
}

function shippingDefaults(db, session) {
  const saved = readCheckout(session);
  if (saved) return saved;
  const user = session.user_id ? findUserById(db, session.user_id) : undefined;
  return user
    ? {
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        ...user.address
      }
    : {};
}

function checkout(ctx) {
  const { db, req, res } = ctx;
  const session = ensureSession(db, req, res);
  const cart = cartSummary(cartItems(db, session.id));
  if (cart.items.length === 0) return redirect(res, '/cart');
  render(
    ctx,
    'Checkout',
    shippingPage({ cart, values: shippingDefaults(db, session) })
  );
}

function postCheckout(ctx) {
  const { db, req, res, body } = ctx;
  const session = ensureSession(db, req, res);
  const cart = cartSummary(cartItems(db, session.id));
  if (cart.items.length === 0) return redirect(res, '/cart');
  const result = validateShipping(body);
  if (!result.ok) {
    return render(
      ctx,
      'Checkout',
      shippingPage({ cart, values: body, errors: result.errors }),
      422
    );
  }
  saveCheckout(db, session.id, result.value);
  redirect(res, '/checkout/payment');
}

function paymentContext(ctx) {
  const { db, req, res } = ctx;
  const session = ensureSession(db, req, res);
  const items = cartItems(db, session.id);
  const shipping = readCheckout(session);
  if (items.length === 0 || !shipping) return undefined;
  return {
    session,
    shipping,
    totals: checkoutTotals(items, shipping.shippingMethod)
  };
}

function payment(ctx) {
  const context = paymentContext(ctx);
  if (!context) return redirect(ctx.res, '/checkout');
  render(ctx, 'Payment', paymentPage(context));
}

function postPayment(ctx) {
  const context = paymentContext(ctx);
  if (!context) return redirect(ctx.res, '/checkout');
  const { nameOnCard, cardNumber, expiry, cvc } = ctx.body;
  const result = placeOrder(ctx.db, context.session, context.shipping, {
    nameOnCard,
    cardNumber,
    expiry,
    cvc
  });
  if (!result.ok) {
    const values = { nameOnCard, cardNumber, expiry };
    return render(
      ctx,
      'Payment',
      paymentPage({ ...context, values, error: result }),
      result.status
    );
  }
  saveCheckout(ctx.db, context.session.id, undefined);
  redirect(ctx.res, `/order/${result.order.number}`);
}

function order(ctx) {
  const session = ensureSession(ctx.db, ctx.req, ctx.res);
  const found = findOrder(ctx.db, ctx.params.number);
  if (!canViewOrder(found, session)) return notFound(ctx);
  render(
    ctx,
    `Order ${found.number}`,
    orderPage({ order: found, signedIn: Boolean(session.user_id) })
  );
}

// Only same-site paths, so a crafted link cannot send people elsewhere.
const safeNext = next =>
  typeof next === 'string' && /^\/(?!\/)/.test(next) ? next : '/account';

function login(ctx) {
  const session = ensureSession(ctx.db, ctx.req, ctx.res);
  const next = ctx.url.searchParams.get('next') ?? '';
  if (session.user_id) return redirect(ctx.res, safeNext(next));
  render(ctx, 'Sign in', loginPage({ next }));
}

function postLogin(ctx) {
  const { db, req, res, body } = ctx;
  const session = ensureSession(db, req, res);
  const user = findUserByEmail(db, String(body.email ?? '').trim());
  if (!user || !verifyPassword(String(body.password ?? ''), user.passwordHash)) {
    const page = loginPage({
      email: body.email,
      next: body.next,
      error: 'Email or password is incorrect'
    });
    return render(ctx, 'Sign in', page, 401);
  }
  signIn(db, session.id, user.id);
  saveCheckout(db, session.id, undefined);
  redirect(res, safeNext(body.next));
}

function account(ctx) {
  const session = ensureSession(ctx.db, ctx.req, ctx.res);
  const user = session.user_id
    ? findUserById(ctx.db, session.user_id)
    : undefined;
  if (!user) return redirect(ctx.res, '/account/login?next=%2Faccount');
  render(
    ctx,
    'Your account',
    accountPage({ user, orders: ordersForUser(ctx.db, user.id) })
  );
}

function postLogout({ db, req, res }) {
  const session = ensureSession(db, req, res);
  signOut(db, session.id);
  setFlash(db, session.id, { type: 'success', message: 'You are signed out' });
  redirect(res, '/');
}

export const notFound = ctx => render(ctx, 'Page not found', notFoundPage(), 404);

export const PAGE_ROUTES = Object.freeze([
  [
    'GET',
    /^\/assets\/site\.css$/,
    sendAsset('text/css; charset=utf-8')(SITE_CSS)
  ],
  [
    'GET',
    /^\/assets\/site\.js$/,
    sendAsset('text/javascript; charset=utf-8')(SITE_JS)
  ],
  ['GET', /^\/$/, home],
  ['GET', /^\/search$/, search],
  ['GET', /^\/category\/(?<slug>[\w-]+)$/, category],
  ['GET', /^\/product\/(?<slug>[\w-]+)$/, product],
  ['GET', /^\/cart$/, cart],
  ['POST', /^\/cart\/add$/, postAddToCart],
  [
    'POST',
    /^\/cart\/update$/,
    postCartChange(updateCartItem, p => `Updated quantity for ${p.name}`)
  ],
  [
    'POST',
    /^\/cart\/remove$/,
    postCartChange(removeFromCart, p => `Removed ${p.name} from your cart`)
  ],
  ['GET', /^\/checkout$/, checkout],
  ['POST', /^\/checkout$/, postCheckout],
  ['GET', /^\/checkout\/payment$/, payment],
  ['POST', /^\/checkout\/payment$/, postPayment],
  ['GET', /^\/order\/(?<number>DS-\d+)$/, order],
  ['GET', /^\/account\/login$/, login],
  ['POST', /^\/account\/login$/, postLogin],
  ['GET', /^\/account$/, account],
  ['POST', /^\/account\/logout$/, postLogout]
]);
