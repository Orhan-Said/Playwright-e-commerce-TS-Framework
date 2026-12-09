// Cart page.
import { esc } from '../http.js';
import { formatMoney } from '../pricing.js';

const row = item => `
  <tr class="cart-item" data-slug="${esc(item.slug)}">
    <td><a href="/product/${esc(item.slug)}">${esc(item.name)}</a></td>
    <td class="unit-price">${formatMoney(item.unitPriceCents)}</td>
    <td>
      <form class="qty-form" method="post" action="/cart/update">
        <input type="hidden" name="productId" value="${item.productId}">
        <label class="visually-hidden" for="qty-${item.productId}">Quantity for ${esc(item.name)}</label>
        <input id="qty-${item.productId}" name="quantity" type="number" min="1" max="99" value="${item.quantity}" required>
        <button type="submit">Update</button>
      </form>
    </td>
    <td class="line-total">${formatMoney(item.lineTotalCents)}</td>
    <td>
      <form method="post" action="/cart/remove">
        <input type="hidden" name="productId" value="${item.productId}">
        <button type="submit" aria-label="Remove ${esc(item.name)}">Remove</button>
      </form>
    </td>
  </tr>`;

export function cartPage({ cart }) {
  if (cart.items.length === 0) {
    return `
      <h1>Your cart</h1>
      <p class="empty-cart">Your cart is empty.</p>
      <p><a href="/">Continue shopping</a></p>`;
  }
  return `
    <h1>Your cart</h1>
    <table class="cart-table">
      <thead><tr><th>Product</th><th>Price</th><th>Quantity</th><th>Total</th><th><span class="visually-hidden">Actions</span></th></tr></thead>
      <tbody>${cart.items.map(row).join('')}</tbody>
    </table>
    <dl class="totals">
      <dt>Items</dt><dd data-testid="cart-item-count">${cart.itemCount}</dd>
      <dt>Subtotal</dt><dd data-testid="cart-subtotal">${formatMoney(cart.subtotalCents)}</dd>
    </dl>
    <p>Standard shipping is free on orders of $100.00 or more.</p>
    <a class="button" href="/checkout">Checkout</a>`;
}
