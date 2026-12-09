// Deterministic seed data. The database is rebuilt from this on every start.
// Prices are in cents. Stock is a fixed limit per cart: orders do not reduce it,
// so repeated test runs see the same numbers.

export const PRODUCTS = Object.freeze([
  {
    slug: 'trail-runner-shoes',
    name: 'Trail Runner Shoes',
    category: 'men',
    description: 'Grippy trail shoes with a cushioned sole.',
    priceCents: 8900,
    stock: 25
  },
  {
    slug: 'leather-derby-shoes',
    name: 'Leather Derby Shoes',
    category: 'men',
    description: 'Brown leather shoes for the office.',
    priceCents: 12900,
    stock: 10
  },
  {
    slug: 'canvas-low-top-shoes',
    name: 'Canvas Low Top Shoes',
    category: 'men',
    description: 'Light canvas shoes for summer.',
    priceCents: 5400,
    stock: 40
  },
  {
    slug: 'court-classic-shoes',
    name: 'Court Classic Shoes',
    category: 'women',
    description: 'White court shoes with a padded collar.',
    priceCents: 7400,
    stock: 30
  },
  {
    slug: 'suede-ankle-boots',
    name: 'Suede Ankle Boots',
    category: 'women',
    description: 'Soft suede boots with a side zip.',
    priceCents: 14900,
    stock: 8
  },
  {
    slug: 'knit-running-shoes',
    name: 'Knit Running Shoes',
    category: 'women',
    description: 'Breathable knit shoes for road running.',
    priceCents: 9900,
    stock: 3
  },
  {
    slug: 'woven-sandals',
    name: 'Woven Sandals',
    category: 'women',
    description: 'Flat sandals with woven straps.',
    priceCents: 4500,
    stock: 0
  },
  {
    slug: 'oxford-cotton-shirt',
    name: 'Oxford Cotton Shirt',
    category: 'men',
    description: 'A button-down shirt in heavy cotton.',
    priceCents: 3950,
    stock: 50
  },
  {
    slug: 'merino-crew-sweater',
    name: 'Merino Crew Sweater',
    category: 'men',
    description: 'Fine merino wool, crew neck.',
    priceCents: 7900,
    stock: 20
  },
  {
    slug: 'linen-wrap-dress',
    name: 'Linen Wrap Dress',
    category: 'women',
    description: 'A midi dress in washed linen.',
    priceCents: 8500,
    stock: 15
  },
  {
    slug: 'denim-jacket',
    name: 'Denim Jacket',
    category: 'women',
    description: 'A cropped jacket in rigid denim.',
    priceCents: 11000,
    stock: 12
  },
  {
    slug: 'canvas-tote-bag',
    name: 'Canvas Tote Bag',
    category: 'accessories',
    description: 'A roomy tote with an inner pocket.',
    priceCents: 2500,
    stock: 60
  },
  {
    slug: 'wool-beanie',
    name: 'Wool Beanie',
    category: 'accessories',
    description: 'A ribbed beanie in lambswool.',
    priceCents: 1900,
    stock: 35
  },
  {
    slug: 'slip-on-boat-shoes',
    name: 'Slip-On Boat Shoes',
    category: 'men',
    description: 'Deck shoes with a non-marking sole.',
    priceCents: 6400,
    stock: 18
  }
]);

// The one predefined shopper. TestData/UsersAndCCards.ts describes the same person,
// and .env.example holds this password encrypted with SECRET.
export const USERS = Object.freeze([
  {
    email: 'test.user@example.test',
    password: 'Demo-Shopper-2026!',
    firstName: 'Test',
    lastName: 'User',
    phone: '7035550142',
    addressLine1: '123 E Main St',
    addressLine2: '',
    city: 'Mc Lean',
    state: 'VA',
    zip: '22109',
    country: 'US'
  }
]);
