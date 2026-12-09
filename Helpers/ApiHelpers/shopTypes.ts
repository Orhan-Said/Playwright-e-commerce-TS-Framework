// Response shapes of the demo shop's REST API (demo-shop/src/api.js).

export interface Product {
  readonly id: number;
  readonly slug: string;
  readonly name: string;
  readonly category: 'men' | 'women' | 'accessories';
  readonly description: string;
  readonly priceCents: number;
  readonly stock: number;
}

export interface ProductPage {
  readonly items: readonly Product[];
  readonly total: number;
  readonly page: number;
  readonly pageSize: number;
}

export interface ApiUser {
  readonly id: number;
  readonly email: string;
  readonly firstName: string;
  readonly lastName: string;
  readonly phone: string;
}

export interface AuthResult {
  readonly token: string;
  readonly user: ApiUser;
}

export interface CartLine {
  readonly productId: number;
  readonly slug: string;
  readonly name: string;
  readonly unitPriceCents: number;
  readonly quantity: number;
  readonly lineTotalCents: number;
}

export interface Cart {
  readonly items: readonly CartLine[];
  readonly itemCount: number;
  readonly subtotalCents: number;
}

export interface Order {
  readonly number: string;
  readonly email: string;
  readonly shippingMethod: 'standard' | 'express';
  readonly subtotalCents: number;
  readonly shippingCents: number;
  readonly totalCents: number;
  readonly cardBrand: string;
  readonly cardLast4: string;
  readonly status: string;
  readonly items: readonly {
    readonly productId: number;
    readonly name: string;
    readonly unitPriceCents: number;
    readonly quantity: number;
  }[];
}

export interface ApiError {
  readonly error: string;
  readonly message: string;
  readonly field?: string;
  readonly errors?: Readonly<Record<string, string>>;
}
