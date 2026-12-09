// Seed products the tests refer to, with their expected names and prices.
// Written out here on purpose rather than imported from demo-shop/src/seed.js,
// so a change to the seed shows up as a failing test.

export interface ProductFixture {
  readonly id: number;
  readonly slug: string;
  readonly name: string;
  readonly price: string;
  readonly priceCents: number;
  readonly stock: number;
}

export const PRODUCTS = {
  trailRunner: {
    id: 1,
    slug: 'trail-runner-shoes',
    name: 'Trail Runner Shoes',
    price: '$89.00',
    priceCents: 8900,
    stock: 25
  },
  leatherDerby: {
    id: 2,
    slug: 'leather-derby-shoes',
    name: 'Leather Derby Shoes',
    price: '$129.00',
    priceCents: 12900,
    stock: 10
  },
  canvasLowTop: {
    id: 3,
    slug: 'canvas-low-top-shoes',
    name: 'Canvas Low Top Shoes',
    price: '$54.00',
    priceCents: 5400,
    stock: 40
  },
  knitRunning: {
    id: 6,
    slug: 'knit-running-shoes',
    name: 'Knit Running Shoes',
    price: '$99.00',
    priceCents: 9900,
    stock: 3
  },
  wovenSandals: {
    id: 7,
    slug: 'woven-sandals',
    name: 'Woven Sandals',
    price: '$45.00',
    priceCents: 4500,
    stock: 0
  },
  oxfordShirt: {
    id: 8,
    slug: 'oxford-cotton-shirt',
    name: 'Oxford Cotton Shirt',
    price: '$39.50',
    priceCents: 3950,
    stock: 50
  },
  toteBag: {
    id: 12,
    slug: 'canvas-tote-bag',
    name: 'Canvas Tote Bag',
    price: '$25.00',
    priceCents: 2500,
    stock: 60
  }
} as const satisfies Record<string, ProductFixture>;

/** Shoes in seed order, which is the default sort. */
export const SHOES_BY_DEFAULT_ORDER = [
  'Trail Runner Shoes',
  'Leather Derby Shoes',
  'Canvas Low Top Shoes',
  'Court Classic Shoes',
  'Knit Running Shoes',
  'Slip-On Boat Shoes'
] as const;
