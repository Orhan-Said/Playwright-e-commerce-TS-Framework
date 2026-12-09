// Checkout rules shared by the REST API and the HTML pages.
import { cartItems, findUserById, insertOrder } from './db.js';
import { checkPayment } from './payment.js';
import { SHIPPING_METHODS, shippingFor, subtotalOf } from './pricing.js';

export const COUNTRIES = Object.freeze({
  US: 'United States',
  CA: 'Canada',
  GB: 'United Kingdom',
  DE: 'Germany'
});

const REQUIRED = Object.freeze({
  email: 'Enter an email address',
  firstName: 'Enter a first name',
  lastName: 'Enter a last name',
  addressLine1: 'Enter a street address',
  city: 'Enter a city',
  state: 'Enter a state or region',
  zip: 'Enter a ZIP or postal code'
});

const trimmed = value => String(value ?? '').trim();

// Returns { ok: true, value } or { ok: false, errors: { field: message } }.
export function validateShipping(input) {
  const value = {
    email: trimmed(input.email).toLowerCase(),
    firstName: trimmed(input.firstName),
    lastName: trimmed(input.lastName),
    addressLine1: trimmed(input.addressLine1),
    addressLine2: trimmed(input.addressLine2),
    city: trimmed(input.city),
    state: trimmed(input.state),
    zip: trimmed(input.zip),
    country: trimmed(input.country) || 'US',
    shippingMethod: trimmed(input.shippingMethod) || 'standard'
  };

  const missing = Object.entries(REQUIRED).filter(([field]) => !value[field]);
  const errors = Object.fromEntries(missing);
  if (value.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.email)) {
    errors.email = 'Enter a valid email address';
  }
  if (!COUNTRIES[value.country])
    errors.country = 'Choose a country from the list';
  if (!SHIPPING_METHODS[value.shippingMethod])
    errors.shippingMethod = 'Choose a shipping method';

  return Object.keys(errors).length ? { ok: false, errors } : { ok: true, value };
}

export function checkoutTotals(items, shippingMethod) {
  const subtotalCents = subtotalOf(items);
  const shippingCents = shippingFor(shippingMethod, subtotalCents);
  return {
    subtotalCents,
    shippingCents,
    totalCents: subtotalCents + shippingCents
  };
}

// Places an order for the session's cart.
// Returns { ok: true, order } or { ok: false, status, code, message, field? }.
export function placeOrder(db, session, shipping, payment) {
  const items = cartItems(db, session.id);
  if (items.length === 0) {
    return {
      ok: false,
      status: 400,
      code: 'empty_cart',
      message: 'Your cart is empty'
    };
  }
  const overStock = items.find(item => item.quantity > item.product.stock);
  if (overStock) {
    return {
      ok: false,
      status: 409,
      code: 'insufficient_stock',
      message: `Only ${overStock.product.stock} of ${overStock.product.name} left in stock`
    };
  }

  const card = checkPayment(payment);
  if (!card.ok) return { ok: false, status: 402, ...card };

  const user = session.user_id ? findUserById(db, session.user_id) : undefined;
  const totals = checkoutTotals(items, shipping.shippingMethod);
  const order = insertOrder(db, {
    sessionId: session.id,
    userId: user?.id ?? null,
    email: user?.email ?? shipping.email,
    shipTo: {
      firstName: shipping.firstName,
      lastName: shipping.lastName,
      addressLine1: shipping.addressLine1,
      addressLine2: shipping.addressLine2,
      city: shipping.city,
      state: shipping.state,
      zip: shipping.zip,
      country: shipping.country
    },
    shippingMethod: shipping.shippingMethod,
    ...totals,
    cardBrand: card.brand,
    cardLast4: card.last4,
    items
  });
  return { ok: true, order };
}

// An order is visible to the session that placed it and to its signed-in owner.
export const canViewOrder = (order, session) =>
  Boolean(
    order &&
    session &&
    (order.sessionId === session.id ||
      (order.userId && order.userId === session.user_id))
  );
