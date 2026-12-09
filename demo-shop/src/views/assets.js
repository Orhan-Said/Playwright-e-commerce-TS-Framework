// The shop's only stylesheet and script, served from /assets.
export const SITE_CSS = `
*, *::before, *::after { box-sizing: border-box; }
body { margin: 0; font: 16px/1.5 system-ui, sans-serif; color: #1d232a; background: #fafaf7; }
a { color: #1f4fd6; }
main { max-width: 1040px; margin: 0 auto; padding: 24px 20px 48px; min-height: 60vh; }
.site-header { display: flex; flex-wrap: wrap; align-items: center; gap: 16px 28px; padding: 14px 20px; background: #12161c; color: #fff; }
.site-header a, .site-header button { color: #fff; }
.logo-icon { font-weight: 700; font-size: 20px; text-decoration: none; }
.categories { display: flex; gap: 18px; flex: 1; }
.header-actions { display: flex; gap: 18px; align-items: center; }
.search-icon, .close-icon { background: none; border: 1px solid #fff6; border-radius: 6px; padding: 4px 10px; cursor: pointer; font: inherit; }
.cart-count { display: inline-block; min-width: 22px; padding: 0 6px; border-radius: 11px; background: #f5c542; color: #12161c; text-align: center; font-weight: 700; }
.search-modal { flex-basis: 100%; }
.search-modal form { display: flex; gap: 8px; }
.search-modal input { flex: 1; padding: 8px 10px; font: inherit; border-radius: 6px; border: 0; }
.breadcrumbs ol { display: flex; gap: 8px; list-style: none; padding: 0; margin: 0 0 8px; font-size: 14px; }
.breadcrumbs li + li::before { content: "/"; margin-right: 8px; color: #888; }
.toolbar { display: flex; align-items: center; gap: 16px; flex-wrap: wrap; margin-bottom: 16px; }
.product-count { margin: 0; color: #555; }
.listing { list-style: none; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 16px; }
.listing-item { background: #fff; border: 1px solid #e3e3dc; border-radius: 10px; padding: 16px; display: grid; gap: 6px; }
.listing-item .product-name { font-weight: 600; }
.price { font-weight: 700; }
.badge { font-size: 12px; color: #a32020; }
.products-pagination { display: flex; gap: 6px; margin-top: 16px; }
.products-pagination button { min-width: 36px; padding: 6px; border: 1px solid #ccc; background: #fff; border-radius: 6px; cursor: pointer; }
.products-pagination button[aria-current="page"] { background: #12161c; color: #fff; }
.flash { padding: 10px 14px; border-radius: 8px; margin-bottom: 16px; }
.flash-success { background: #e4f6e8; border: 1px solid #9bd3a7; }
.flash-error, .error-summary { background: #fdeaea; border: 1px solid #e39b9b; }
.error-summary { padding: 10px 14px; border-radius: 8px; margin-bottom: 16px; }
.error-summary h2 { font-size: 16px; margin: 0 0 4px; }
.field { display: grid; gap: 4px; margin-bottom: 12px; }
.field input, .field select { padding: 8px 10px; font: inherit; border: 1px solid #bbb; border-radius: 6px; max-width: 420px; }
.field input[aria-invalid="true"] { border-color: #c62828; }
.field-error { color: #c62828; margin: 0; font-size: 14px; }
button.primary, a.button { display: inline-block; padding: 10px 18px; border: 0; border-radius: 8px; background: #1f4fd6; color: #fff; font: inherit; font-weight: 600; text-decoration: none; cursor: pointer; }
button:disabled { background: #999; cursor: not-allowed; }
.cart-table { width: 100%; border-collapse: collapse; background: #fff; }
.cart-table th, .cart-table td { padding: 10px; border-bottom: 1px solid #e3e3dc; text-align: left; }
.qty-form { display: flex; gap: 6px; }
.qty-form input { width: 64px; padding: 4px 6px; }
.two-col { display: grid; grid-template-columns: 2fr 1fr; gap: 32px; }
aside { background: #fff; border: 1px solid #e3e3dc; border-radius: 10px; padding: 16px; align-self: start; }
dl.totals { display: grid; grid-template-columns: 1fr auto; gap: 4px 16px; }
dl.totals dd { margin: 0; text-align: right; }
fieldset { border: 1px solid #ddd; border-radius: 8px; margin: 0 0 12px; }
.visually-hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
.site-footer { padding: 20px; border-top: 1px solid #e3e3dc; text-align: center; color: #555; font-size: 14px; }
.card-icons { display: flex; gap: 8px; justify-content: center; list-style: none; padding: 0; }
@media (max-width: 700px) {
  .two-col { grid-template-columns: 1fr; }
  .categories { flex-basis: 100%; order: 3; }
  .cart-table thead { display: none; }
  .cart-table tr { display: grid; grid-template-columns: 1fr auto; gap: 4px 12px; padding: 10px 0; border-bottom: 1px solid #e3e3dc; }
  .cart-table td { border: 0; padding: 2px 0; }
}
`;

export const SITE_JS = `
const modal = document.getElementById('search-modal');
const openButton = document.querySelector('.search-icon');
const closeButton = document.querySelector('.close-icon');
function setSearchOpen(open) {
  modal.hidden = !open;
  openButton.setAttribute('aria-expanded', String(open));
  if (open) modal.querySelector('input').focus();
}
openButton.addEventListener('click', () => setSearchOpen(modal.hidden));
closeButton.addEventListener('click', () => setSearchOpen(false));
for (const select of document.querySelectorAll('select[data-autosubmit]')) {
  select.addEventListener('change', () => select.form.requestSubmit());
}
`;
