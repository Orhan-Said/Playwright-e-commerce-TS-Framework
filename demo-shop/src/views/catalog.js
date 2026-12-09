// Home, search, category and product pages.
import { esc } from '../http.js';
import { formatMoney } from '../pricing.js';
import { breadcrumbs } from './layout.js';

export const PAGE_SIZE = 4;

const CATEGORY_NAMES = Object.freeze({
  men: 'Men',
  women: 'Women',
  accessories: 'Accessories'
});
export const categoryName = slug => CATEGORY_NAMES[slug];

const productCard = p => `
  <li class="listing-item">
    <a class="product-name" href="/product/${esc(p.slug)}">${esc(p.name)}</a>
    <span class="price">${formatMoney(p.priceCents)}</span>
    ${p.stock === 0 ? '<span class="badge">Out of stock</span>' : ''}
  </li>`;

const productList = products =>
  products.length
    ? `<ul class="listing" aria-label="Products">${products.map(productCard).join('')}</ul>`
    : '<p class="no-results">No products found.</p>';

export const homePage = ({ products }) => `
  <h1>Demo Shop</h1>
  <p>Shoes, clothes and a few accessories. Search above or pick a category.</p>
  <h2>Featured</h2>
  ${productList(products)}`;

function hiddenInputs(params) {
  return Object.entries(params)
    .filter(([, value]) => value)
    .map(
      ([name, value]) =>
        `<input type="hidden" name="${name}" value="${esc(value)}">`
    )
    .join('');
}

const sortOption = (value, label, current) =>
  `<option value="${value}"${value === current ? ' selected' : ''}>${label}</option>`;

// Search and category listings share one template.
export function listingPage({
  heading,
  trail,
  action,
  query,
  products,
  total,
  page
}) {
  const { q = '', sort = '', dir = 'asc' } = query;
  const pages = Math.max(Math.ceil(total / PAGE_SIZE), 1);
  const nextDir = dir === 'desc' ? 'asc' : 'desc';
  const toggleHref = `${action}?${new URLSearchParams({ ...(q && { q }), sort, dir: nextDir })}`;
  const pagination =
    pages > 1
      ? `<form class="products-pagination" method="get" action="${action}" aria-label="Pages">
          ${hiddenInputs({ q, sort, dir })}
          ${Array.from({ length: pages }, (_, i) => i + 1)
            .map(
              n =>
                `<button name="page" value="${n}"${n === page ? ' aria-current="page"' : ''}>${n}</button>`
            )
            .join('')}
        </form>`
      : '';

  return `
    ${breadcrumbs(trail)}
    <h1>${esc(heading)}</h1>
    <div class="toolbar">
      <p class="product-count">${total} ${total === 1 ? 'product' : 'products'}</p>
      <form class="product-sorting-inner" method="get" action="${action}">
        ${hiddenInputs({ q, dir })}
        <label for="sort">Sort by</label>
        <select id="sort" name="sort" data-autosubmit>
          ${sortOption('', 'Default', sort)}${sortOption('price', 'Price', sort)}${sortOption('name', 'Name', sort)}
        </select>
        <noscript><button>Apply</button></noscript>
      </form>
      <div class="sort-direction">
        <a href="${esc(toggleHref)}" aria-label="Sort ${nextDir === 'desc' ? 'descending' : 'ascending'}">${dir === 'desc' ? 'Descending' : 'Ascending'}</a>
      </div>
    </div>
    ${productList(products)}
    ${pagination}`;
}

function stockText(stock) {
  if (stock === 0) return 'Out of stock';
  if (stock <= 3) return `Only ${stock} left`;
  return 'In stock';
}

export const productPage = ({ product }) => `
  ${breadcrumbs([
    { label: 'Home', href: '/' },
    {
      label: categoryName(product.category),
      href: `/category/${product.category}`
    },
    { label: product.name }
  ])}
  <article class="product">
    <h1>${esc(product.name)}</h1>
    <p class="price" data-testid="product-price">${formatMoney(product.priceCents)}</p>
    <p class="description">${esc(product.description)}</p>
    <p class="stock" data-testid="stock-status">${stockText(product.stock)}</p>
    <form method="post" action="/cart/add">
      <input type="hidden" name="productId" value="${product.id}">
      <div class="field">
        <label for="quantity">Quantity</label>
        <input id="quantity" name="quantity" type="number" min="1" max="99" value="1" required>
      </div>
      <button class="primary" type="submit"${product.stock === 0 ? ' disabled' : ''}>Add to cart</button>
    </form>
  </article>`;

export const notFoundPage = () => `
  <h1>Page not found</h1>
  <p><a href="/">Back to the shop</a></p>`;
