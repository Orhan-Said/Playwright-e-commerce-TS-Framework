// Cart totals and shipping. All amounts are integer cents.
export const SHIPPING_METHODS = Object.freeze({
  standard: { label: 'Standard (3 to 5 days)', cents: 499, freeFromCents: 10000 },
  express: { label: 'Express (next day)', cents: 1499, freeFromCents: undefined }
});

export const subtotalOf = items =>
  items.reduce((sum, item) => sum + item.product.priceCents * item.quantity, 0);

export function shippingFor(method, subtotalCents) {
  const option = SHIPPING_METHODS[method];
  if (!option) throw new Error(`Unknown shipping method: ${method}`);
  return option.freeFromCents !== undefined &&
    subtotalCents >= option.freeFromCents
    ? 0
    : option.cents;
}

export function cartSummary(items) {
  return {
    items: items.map(item => ({
      productId: item.product.id,
      slug: item.product.slug,
      name: item.product.name,
      unitPriceCents: item.product.priceCents,
      quantity: item.quantity,
      lineTotalCents: item.product.priceCents * item.quantity
    })),
    itemCount: items.reduce((sum, item) => sum + item.quantity, 0),
    subtotalCents: subtotalOf(items)
  };
}

export const formatMoney = cents =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(
    cents / 100
  );
