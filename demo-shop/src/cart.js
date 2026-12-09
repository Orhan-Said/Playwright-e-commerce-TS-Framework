// Cart rules shared by the REST API, GraphQL and the HTML pages.
// Each function returns { ok: true } or { ok: false, status, code, message }.
import {
  cartQuantity,
  findProduct,
  removeCartItem,
  setCartQuantity
} from './db.js';

const MAX_QUANTITY = 99;

const fail = (status, code, message) => ({ ok: false, status, code, message });

function parseQuantity(raw) {
  const quantity = Number(raw);
  return Number.isInteger(quantity) && quantity >= 1 && quantity <= MAX_QUANTITY
    ? quantity
    : undefined;
}

function checkStock(product, quantity) {
  if (product.stock === 0)
    return fail(409, 'out_of_stock', `${product.name} is out of stock`);
  if (quantity > product.stock) {
    return fail(409, 'insufficient_stock', `Only ${product.stock} left in stock`);
  }
  return { ok: true };
}

export function addToCart(db, sessionId, productId, rawQuantity) {
  const quantity = parseQuantity(rawQuantity);
  if (quantity === undefined) {
    return fail(
      400,
      'invalid_quantity',
      `Quantity must be a whole number from 1 to ${MAX_QUANTITY}`
    );
  }
  const product = findProduct(db, productId);
  if (!product) return fail(404, 'product_not_found', 'Product not found');

  const total = cartQuantity(db, sessionId, product.id) + quantity;
  const stock = checkStock(product, total);
  if (!stock.ok) return stock;

  setCartQuantity(db, sessionId, product.id, total);
  return { ok: true, product };
}

export function updateCartItem(db, sessionId, productId, rawQuantity) {
  const quantity = parseQuantity(rawQuantity);
  if (quantity === undefined) {
    return fail(
      400,
      'invalid_quantity',
      `Quantity must be a whole number from 1 to ${MAX_QUANTITY}`
    );
  }
  const product = findProduct(db, productId);
  if (!product || cartQuantity(db, sessionId, product.id) === 0) {
    return fail(404, 'not_in_cart', 'That product is not in the cart');
  }
  const stock = checkStock(product, quantity);
  if (!stock.ok) return stock;

  setCartQuantity(db, sessionId, product.id, quantity);
  return { ok: true, product };
}

export function removeFromCart(db, sessionId, productId) {
  const product = findProduct(db, productId);
  return product && removeCartItem(db, sessionId, product.id)
    ? { ok: true, product }
    : fail(404, 'not_in_cart', 'That product is not in the cart');
}
