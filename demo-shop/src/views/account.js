// Sign-in and account pages.
import { esc } from '../http.js';
import { formatMoney } from '../pricing.js';
import { field } from './layout.js';

export const loginPage = ({ email = '', next = '', error }) => `
  <h1>Sign in</h1>
  ${error ? `<div class="flash flash-error" role="alert">${esc(error)}</div>` : ''}
  <form method="post" action="/account/login">
    <input type="hidden" name="next" value="${esc(next)}">
    ${field({ name: 'email', label: 'Email', type: 'email', value: email, attrs: 'autocomplete="username" required' })}
    ${field({ name: 'password', label: 'Password', type: 'password', attrs: 'autocomplete="current-password" required' })}
    <button class="primary" type="submit">Sign in</button>
  </form>`;

const orderRow = o => `
  <tr>
    <td><a href="/order/${esc(o.number)}">${esc(o.number)}</a></td>
    <td>${esc(o.createdAt.slice(0, 10))}</td>
    <td>${o.items.reduce((n, i) => n + i.quantity, 0)}</td>
    <td>${formatMoney(o.totalCents)}</td>
    <td>${esc(o.status)}</td>
  </tr>`;

export const accountPage = ({ user, orders }) => `
  <h1>Your account</h1>
  <p>Signed in as <strong data-testid="account-email">${esc(user.email)}</strong></p>
  <h2>Orders</h2>
  ${
    orders.length
      ? `<table class="cart-table" aria-label="Order history">
          <thead><tr><th>Order</th><th>Date</th><th>Items</th><th>Total</th><th>Status</th></tr></thead>
          <tbody>${orders.map(orderRow).join('')}</tbody>
        </table>`
      : '<p>You have no orders yet.</p>'
  }
  <form method="post" action="/account/logout">
    <button type="submit">Sign out</button>
  </form>`;
