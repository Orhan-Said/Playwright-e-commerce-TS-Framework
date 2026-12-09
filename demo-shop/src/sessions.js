// A session is one browser or one API client. It owns a cart, and a user once
// signed in. The same id works as the `sid` cookie and as a Bearer token, so a
// test can sign in through the API and hand the session to the browser.
import { randomUUID } from 'node:crypto';
import { getCookie, setSessionCookie } from './http.js';

export const findSession = (db, id) =>
  id ? db.prepare('SELECT * FROM sessions WHERE id = ?').get(id) : undefined;

function bearerToken(req) {
  const header = req.headers.authorization ?? '';
  return header.startsWith('Bearer ') ? header.slice(7).trim() : undefined;
}

// Sessions created during this request, before the browser has the cookie.
const createdForRequest = new WeakMap();

// Returns the caller's session, or undefined. Never creates one.
export const currentSession = (db, req) =>
  findSession(db, bearerToken(req)) ??
  findSession(db, getCookie(req, 'sid')) ??
  findSession(db, createdForRequest.get(req));

// Returns the caller's session, creating one (and its cookie) if needed.
export function ensureSession(db, req, res) {
  const existing = currentSession(db, req);
  if (existing) return existing;
  const id = randomUUID();
  db.prepare('INSERT INTO sessions (id) VALUES (?)').run(id);
  setSessionCookie(res, id);
  createdForRequest.set(req, id);
  return findSession(db, id);
}

export function createSignedInSession(db, userId) {
  const id = randomUUID();
  db.prepare('INSERT INTO sessions (id, user_id) VALUES (?, ?)').run(id, userId);
  return id;
}

export const signIn = (db, sessionId, userId) =>
  db
    .prepare('UPDATE sessions SET user_id = ? WHERE id = ?')
    .run(userId, sessionId);

export const signOut = (db, sessionId) =>
  db
    .prepare(
      'UPDATE sessions SET user_id = NULL, checkout_json = NULL WHERE id = ?'
    )
    .run(sessionId);

export const saveCheckout = (db, sessionId, checkout) =>
  db
    .prepare('UPDATE sessions SET checkout_json = ? WHERE id = ?')
    .run(checkout ? JSON.stringify(checkout) : null, sessionId);

export const readCheckout = session =>
  session?.checkout_json ? JSON.parse(session.checkout_json) : undefined;

export const setFlash = (db, sessionId, flash) =>
  db
    .prepare('UPDATE sessions SET flash = ? WHERE id = ?')
    .run(JSON.stringify(flash), sessionId);

// Reads and clears the one-time message shown after a redirect.
export function takeFlash(db, session) {
  if (!session?.flash) return undefined;
  db.prepare('UPDATE sessions SET flash = NULL WHERE id = ?').run(session.id);
  return JSON.parse(session.flash);
}
