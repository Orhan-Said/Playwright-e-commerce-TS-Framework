// Checkout: shipping step, payment step, and order confirmation.
import { COUNTRIES } from '../checkout.js';
import { esc } from '../http.js';
import { SHIPPING_METHODS, formatMoney, shippingFor } from '../pricing.js';
import { errorSummary, field } from './layout.js';

const summaryAside = cart => `
  <aside aria-label="Order summary">
    <h2>Order summary</h2>
    <ul>${cart.items.map(i => `<li>${esc(i.name)} x ${i.quantity}: ${formatMoney(i.lineTotalCents)}</li>`).join('')}</ul>
    <dl class="totals"><dt>Subtotal</dt><dd>${formatMoney(cart.subtotalCents)}</dd></dl>
  </aside>`;

function countrySelect(current, errors) {
  const options = Object.entries(COUNTRIES)
    .map(
      ([code, name]) =>
        `<option value="${code}"${code === current ? ' selected' : ''}>${name}</option>`
    )
    .join('');
  return `
    <div class="field">
      <label for="country">Country</label>
      <select id="country" name="country">${options}</select>
      ${errors.country ? `<p class="field-error">${esc(errors.country)}</p>` : ''}
    </div>`;
}

function shippingOptions(current, subtotalCents) {
  return Object.entries(SHIPPING_METHODS)
    .map(([value, option]) => {
      const cents = shippingFor(value, subtotalCents);
      const price = cents === 0 ? 'Free' : formatMoney(cents);
      return `
        <div>
          <input type="radio" id="ship-${value}" name="shippingMethod" value="${value}"${value === current ? ' checked' : ''}>
          <label for="ship-${value}">${option.label}, ${price}</label>
        </div>`;
    })
    .join('');
}

export function shippingPage({ cart, values, errors = {} }) {
  const f = (name, label, extra = {}) =>
    field({ name, label, value: values[name], errors, ...extra });
  return `
    <h1>Checkout</h1>
    <p>Step 1 of 2: shipping</p>
    ${errorSummary(errors)}
    <div class="two-col">
      <form method="post" action="/checkout" novalidate>
        <h2>Contact</h2>
        ${f('email', 'Email', { type: 'email', attrs: 'autocomplete="email"' })}
        <h2>Shipping address</h2>
        ${f('firstName', 'First name', { attrs: 'autocomplete="given-name"' })}
        ${f('lastName', 'Last name', { attrs: 'autocomplete="family-name"' })}
        ${f('addressLine1', 'Address', { attrs: 'autocomplete="address-line1"' })}
        ${f('addressLine2', 'Apartment, suite (optional)', { attrs: 'autocomplete="address-line2"' })}
        ${f('city', 'City', { attrs: 'autocomplete="address-level2"' })}
        ${f('state', 'State or region', { attrs: 'autocomplete="address-level1"' })}
        ${f('zip', 'ZIP or postal code', { attrs: 'autocomplete="postal-code"' })}
        ${countrySelect(values.country || 'US', errors)}
        <fieldset>
          <legend>Shipping method</legend>
          ${shippingOptions(values.shippingMethod || 'standard', cart.subtotalCents)}
        </fieldset>
        <button class="primary" type="submit">Continue to payment</button>
      </form>
      ${summaryAside(cart)}
    </div>`;
}

const totalsList = totals => `
  <dl class="totals" aria-label="Order totals">
    <dt>Subtotal</dt><dd data-testid="subtotal">${formatMoney(totals.subtotalCents)}</dd>
    <dt>Shipping</dt><dd data-testid="shipping">${totals.shippingCents === 0 ? 'Free' : formatMoney(totals.shippingCents)}</dd>
    <dt>Total</dt><dd data-testid="total">${formatMoney(totals.totalCents)}</dd>
  </dl>`;

const addressLine = s =>
  [
    `${s.firstName} ${s.lastName}`,
    s.addressLine1,
    s.addressLine2,
    `${s.city}, ${s.state} ${s.zip}`,
    COUNTRIES[s.country]
  ]
    .filter(Boolean)
    .map(esc)
    .join(', ');

export function paymentPage({ shipping, totals, values = {}, error }) {
  const errors = error ? { [error.field]: error.message } : {};
  const f = (name, label, attrs) =>
    field({ name, label, value: values[name], errors, attrs });
  return `
    <h1>Payment</h1>
    <p>Step 2 of 2: payment</p>
    ${error ? `<div class="flash flash-error" role="alert">${esc(error.message)}</div>` : ''}
    <div class="two-col">
      <form method="post" action="/checkout/payment" novalidate>
        ${f('nameOnCard', 'Name on card', 'autocomplete="cc-name"')}
        ${f('cardNumber', 'Card number', 'inputmode="numeric" autocomplete="cc-number"')}
        ${f('expiry', 'Expiry date (MM/YY)', 'autocomplete="cc-exp" placeholder="MM/YY"')}
        ${f('cvc', 'Security code', 'inputmode="numeric" autocomplete="cc-csc"')}
        <button class="primary" type="submit">Pay ${formatMoney(totals.totalCents)}</button>
      </form>
      <aside aria-label="Order summary">
        <h2>Order summary</h2>
        <p data-testid="ship-to">Ship to: ${addressLine(shipping)}</p>
        <p data-testid="contact-email">Email: ${esc(shipping.email)}</p>
        <p>${esc(SHIPPING_METHODS[shipping.shippingMethod].label)}</p>
        ${totalsList(totals)}
        <p><a href="/checkout">Change shipping details</a></p>
      </aside>
    </div>`;
}

export const orderPage = ({ order, signedIn }) => `
  <h1>Thank you for your order</h1>
  <p>Order number <strong data-testid="order-number">${esc(order.number)}</strong></p>
  <p>Order email: <span data-testid="order-email">${esc(order.email)}</span></p>
  <table class="cart-table" aria-label="Items ordered">
    <thead><tr><th>Product</th><th>Quantity</th><th>Price</th></tr></thead>
    <tbody>${order.items
      .map(
        i =>
          `<tr><td>${esc(i.name)}</td><td>${i.quantity}</td><td>${formatMoney(i.unitPriceCents)}</td></tr>`
      )
      .join('')}</tbody>
  </table>
  ${totalsList(order)}
  <p data-testid="ship-to">Ship to: ${addressLine(order.shipTo)}</p>
  <p data-testid="paid-with">Paid with ${esc(order.cardBrand)} ending ${esc(order.cardLast4)}</p>
  ${signedIn ? '<p><a href="/account">View your orders</a></p>' : '<p><a href="/">Continue shopping</a></p>'}`;
