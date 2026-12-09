// SQLite store for the demo shop (node:sqlite, no extra packages).
// The file is deleted and reseeded on every start so runs are repeatable.
import { mkdirSync, rmSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { hashPassword } from './passwords.js';
import { PRODUCTS, USERS } from './seed.js';

const SCHEMA = `
  CREATE TABLE products (
    id INTEGER PRIMARY KEY,
    slug TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    description TEXT NOT NULL,
    price_cents INTEGER NOT NULL,
    stock INTEGER NOT NULL
  );
  CREATE TABLE users (
    id INTEGER PRIMARY KEY,
    email TEXT NOT NULL UNIQUE COLLATE NOCASE,
    password_hash TEXT NOT NULL,
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    phone TEXT NOT NULL DEFAULT '',
    address_line1 TEXT NOT NULL DEFAULT '',
    address_line2 TEXT NOT NULL DEFAULT '',
    city TEXT NOT NULL DEFAULT '',
    state TEXT NOT NULL DEFAULT '',
    zip TEXT NOT NULL DEFAULT '',
    country TEXT NOT NULL DEFAULT 'US'
  );
  CREATE TABLE sessions (
    id TEXT PRIMARY KEY,
    user_id INTEGER REFERENCES users(id),
    checkout_json TEXT,
    flash TEXT
  );
  CREATE TABLE cart_items (
    session_id TEXT NOT NULL REFERENCES sessions(id),
    product_id INTEGER NOT NULL REFERENCES products(id),
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    PRIMARY KEY (session_id, product_id)
  );
  CREATE TABLE orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    number TEXT UNIQUE,
    session_id TEXT NOT NULL,
    user_id INTEGER REFERENCES users(id),
    email TEXT NOT NULL,
    ship_to_json TEXT NOT NULL,
    shipping_method TEXT NOT NULL,
    subtotal_cents INTEGER NOT NULL,
    shipping_cents INTEGER NOT NULL,
    total_cents INTEGER NOT NULL,
    card_brand TEXT NOT NULL,
    card_last4 TEXT NOT NULL,
    status TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
  CREATE TABLE order_items (
    order_id INTEGER NOT NULL REFERENCES orders(id),
    product_id INTEGER NOT NULL REFERENCES products(id),
    name TEXT NOT NULL,
    unit_price_cents INTEGER NOT NULL,
    quantity INTEGER NOT NULL
  );
`;

export function openDatabase(file) {
  mkdirSync(dirname(file), { recursive: true });
  for (const suffix of ['', '-wal', '-shm'])
    rmSync(file + suffix, { force: true });

  const db = new DatabaseSync(file);
  db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  db.exec(SCHEMA);
  seed(db);
  return db;
}

function seed(db) {
  const insertProduct = db.prepare(
    `INSERT INTO products (slug, name, category, description, price_cents, stock)
     VALUES (?, ?, ?, ?, ?, ?)`
  );
  for (const p of PRODUCTS) {
    insertProduct.run(
      p.slug,
      p.name,
      p.category,
      p.description,
      p.priceCents,
      p.stock
    );
  }
  for (const u of USERS) createUser(db, u);
}

export function createUser(db, user) {
  const result = db
    .prepare(
      `INSERT INTO users (email, password_hash, first_name, last_name, phone,
         address_line1, address_line2, city, state, zip, country)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      user.email,
      hashPassword(user.password),
      user.firstName,
      user.lastName,
      user.phone ?? '',
      user.addressLine1 ?? '',
      user.addressLine2 ?? '',
      user.city ?? '',
      user.state ?? '',
      user.zip ?? '',
      user.country ?? 'US'
    );
  return findUserById(db, Number(result.lastInsertRowid));
}

const toProduct = row =>
  row && {
    id: row.id,
    slug: row.slug,
    name: row.name,
    category: row.category,
    description: row.description,
    priceCents: row.price_cents,
    stock: row.stock
  };

const toUser = row =>
  row && {
    id: row.id,
    email: row.email,
    passwordHash: row.password_hash,
    firstName: row.first_name,
    lastName: row.last_name,
    phone: row.phone,
    address: {
      addressLine1: row.address_line1,
      addressLine2: row.address_line2,
      city: row.city,
      state: row.state,
      zip: row.zip,
      country: row.country
    }
  };

const SORTS = { price: 'price_cents', name: 'name' };

export function searchProducts(
  db,
  { search = '', category = '', sort = '', dir = 'asc' }
) {
  const column = SORTS[sort] ?? 'id';
  const direction = dir === 'desc' ? 'DESC' : 'ASC';
  const rows = db
    .prepare(
      `SELECT * FROM products
       WHERE (? = '' OR name LIKE ? OR description LIKE ?)
         AND (? = '' OR category = ?)
       ORDER BY ${column} ${direction}, id ASC`
    )
    .all(search, `%${search}%`, `%${search}%`, category, category);
  return rows.map(toProduct);
}

export const findProduct = (db, idOrSlug) =>
  toProduct(
    db
      .prepare('SELECT * FROM products WHERE id = ? OR slug = ?')
      .get(Number(idOrSlug) || -1, String(idOrSlug))
  );

export const findUserById = (db, id) =>
  toUser(db.prepare('SELECT * FROM users WHERE id = ?').get(id));

export const findUserByEmail = (db, email) =>
  toUser(db.prepare('SELECT * FROM users WHERE email = ?').get(email));

export function cartItems(db, sessionId) {
  return db
    .prepare(
      `SELECT c.quantity, p.* FROM cart_items c JOIN products p ON p.id = c.product_id
       WHERE c.session_id = ? ORDER BY p.id`
    )
    .all(sessionId)
    .map(row => ({ product: toProduct(row), quantity: row.quantity }));
}

export const cartQuantity = (db, sessionId, productId) =>
  db
    .prepare(
      'SELECT quantity FROM cart_items WHERE session_id = ? AND product_id = ?'
    )
    .get(sessionId, productId)?.quantity ?? 0;

export function setCartQuantity(db, sessionId, productId, quantity) {
  db.prepare(
    `INSERT INTO cart_items (session_id, product_id, quantity) VALUES (?, ?, ?)
     ON CONFLICT (session_id, product_id) DO UPDATE SET quantity = excluded.quantity`
  ).run(sessionId, productId, quantity);
}

export const removeCartItem = (db, sessionId, productId) =>
  db
    .prepare('DELETE FROM cart_items WHERE session_id = ? AND product_id = ?')
    .run(sessionId, productId).changes > 0;

export const clearCart = (db, sessionId) =>
  db.prepare('DELETE FROM cart_items WHERE session_id = ?').run(sessionId);

export function insertOrder(db, order) {
  db.exec('BEGIN');
  try {
    const result = db
      .prepare(
        `INSERT INTO orders (session_id, user_id, email, ship_to_json, shipping_method,
           subtotal_cents, shipping_cents, total_cents, card_brand, card_last4, status, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'paid', ?)`
      )
      .run(
        order.sessionId,
        order.userId,
        order.email,
        JSON.stringify(order.shipTo),
        order.shippingMethod,
        order.subtotalCents,
        order.shippingCents,
        order.totalCents,
        order.cardBrand,
        order.cardLast4,
        new Date().toISOString()
      );
    const id = Number(result.lastInsertRowid);
    const number = `DS-${String(id).padStart(6, '0')}`;
    db.prepare('UPDATE orders SET number = ? WHERE id = ?').run(number, id);
    const insertItem = db.prepare(
      `INSERT INTO order_items (order_id, product_id, name, unit_price_cents, quantity)
       VALUES (?, ?, ?, ?, ?)`
    );
    for (const item of order.items) {
      insertItem.run(
        id,
        item.product.id,
        item.product.name,
        item.product.priceCents,
        item.quantity
      );
    }
    clearCart(db, order.sessionId);
    db.exec('COMMIT');
    return findOrder(db, number);
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

function toOrder(db, row) {
  if (!row) return undefined;
  const items = db
    .prepare('SELECT * FROM order_items WHERE order_id = ? ORDER BY rowid')
    .all(row.id)
    .map(i => ({
      productId: i.product_id,
      name: i.name,
      unitPriceCents: i.unit_price_cents,
      quantity: i.quantity
    }));
  return {
    number: row.number,
    sessionId: row.session_id,
    userId: row.user_id,
    email: row.email,
    shipTo: JSON.parse(row.ship_to_json),
    shippingMethod: row.shipping_method,
    subtotalCents: row.subtotal_cents,
    shippingCents: row.shipping_cents,
    totalCents: row.total_cents,
    cardBrand: row.card_brand,
    cardLast4: row.card_last4,
    status: row.status,
    createdAt: row.created_at,
    items
  };
}

export const findOrder = (db, number) =>
  toOrder(db, db.prepare('SELECT * FROM orders WHERE number = ?').get(number));

export const ordersForUser = (db, userId) =>
  db
    .prepare('SELECT * FROM orders WHERE user_id = ? ORDER BY id DESC')
    .all(userId)
    .map(row => toOrder(db, row));
