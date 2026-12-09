// Page shell: header with search, account and cart links, footer with card icons.
import { esc } from '../http.js';

const CARDS = [
  { id: 'pi-visa', name: 'Visa', label: 'VISA', color: '#1a1f71' },
  { id: 'pi-master', name: 'Mastercard', label: 'MC', color: '#eb001b' },
  {
    id: 'pi-american_express',
    name: 'American Express',
    label: 'AMEX',
    color: '#2e77bc'
  },
  { id: 'pi-discover', name: 'Discover', label: 'DISC', color: '#e55c20' }
];

const cardIcon = card => `
  <li>
    <svg role="img" aria-labelledby="${card.id}" viewBox="0 0 38 24" width="38" height="24">
      <title id="${card.id}">${card.name}</title>
      <rect width="38" height="24" rx="3" fill="${card.color}"/>
      <text x="19" y="16" text-anchor="middle" font-size="8" font-family="sans-serif" fill="#fff">${card.label}</text>
    </svg>
  </li>`;

function header({ user, cartCount }) {
  const account = user
    ? `<a href="/account" class="user-icon">Account</a>`
    : `<a href="/account/login" class="user-icon">Sign in</a>`;
  return `
  <header class="site-header">
    <a class="logo-icon" href="/" aria-label="Demo Shop home">Demo Shop</a>
    <nav class="categories" aria-label="Categories">
      <a href="/category/men">Men</a>
      <a href="/category/women">Women</a>
      <a href="/category/accessories">Accessories</a>
    </nav>
    <div class="header-actions">
      <button type="button" class="search-icon" aria-label="Open search" aria-controls="search-modal" aria-expanded="false">Search</button>
      ${account}
      <a href="/cart" class="cart-link" aria-label="Cart, ${cartCount} items">Cart <span class="cart-count">${cartCount}</span></a>
    </div>
    <div id="search-modal" class="search-modal" role="dialog" aria-label="Search" hidden>
      <form action="/search" method="get" role="search">
        <input type="search" name="q" placeholder="Search" aria-label="Search products" autocomplete="off">
        <button type="submit">Go</button>
        <button type="button" class="close-icon" aria-label="Close search">Close</button>
      </form>
    </div>
  </header>`;
}

const footer = () => `
  <footer class="site-footer">
    <p>Demo Shop is a local test target for this framework. Payments are fake.</p>
    <ul class="card-icons" aria-label="Accepted cards">${CARDS.map(cardIcon).join('')}</ul>
  </footer>`;

export function flashMessage(flash) {
  if (!flash) return '';
  const role = flash.type === 'error' ? 'alert' : 'status';
  return `<div class="flash flash-${esc(flash.type)}" role="${role}">${esc(flash.message)}</div>`;
}

export const layout = ({
  title,
  body,
  user,
  cartCount = 0,
  flash
}) => `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(title)} | Demo Shop</title>
  <link rel="stylesheet" href="/assets/site.css">
</head>
<body>
  ${header({ user, cartCount })}
  <main>
    ${flashMessage(flash)}
    ${body}
  </main>
  ${footer()}
  <script src="/assets/site.js" defer></script>
</body>
</html>`;

export const breadcrumbs = trail => `
  <nav aria-label="Breadcrumb" class="breadcrumbs">
    <ol>${trail
      .map(({ label, href }) =>
        href
          ? `<li><a href="${esc(href)}">${esc(label)}</a></li>`
          : `<li aria-current="page">${esc(label)}</li>`
      )
      .join('')}</ol>
  </nav>`;

// Renders a labelled form field with an inline error, if any.
export function field({
  name,
  label,
  value = '',
  type = 'text',
  errors = {},
  attrs = ''
}) {
  const error = errors[name];
  const describedBy = error
    ? ` aria-describedby="${name}-error" aria-invalid="true"`
    : '';
  return `
    <div class="field">
      <label for="${name}">${esc(label)}</label>
      <input id="${name}" name="${name}" type="${type}" value="${esc(value)}"${describedBy} ${attrs}>
      ${error ? `<p class="field-error" id="${name}-error">${esc(error)}</p>` : ''}
    </div>`;
}

export function errorSummary(errors) {
  const messages = Object.values(errors ?? {});
  if (messages.length === 0) return '';
  return `
    <div class="error-summary" role="alert">
      <h2>There is a problem</h2>
      <ul>${messages.map(m => `<li>${esc(m)}</li>`).join('')}</ul>
    </div>`;
}
