// Shop actions over REST, for test setup: register, sign in, fill a cart, order.
// Each method expects success and throws with the response body otherwise.
// For status-code checks, call RestClient directly.
import type {
  CreditCardData,
  ShippingDetails,
  UserData
} from '@datatypes/CustomDataTypes';
import type { RestClient, RestResponse } from './RESTHelper';
import type { AuthResult, Cart, Order, Product } from './shopTypes';

function expectStatus<T>(response: RestResponse<unknown>, status: number): T {
  if (response.status !== status) {
    throw new Error(
      `Expected HTTP ${status}, got ${response.status}: ${JSON.stringify(response.body)}`
    );
  }
  return response.body as T;
}

export const toRegistration = (user: UserData) => ({
  email: user.email,
  password: user.password,
  firstName: user.firstName,
  lastName: user.lastName,
  phone: user.phoneNumber,
  address: {
    addressLine1: user.address.addressLine1,
    addressLine2: user.address.addressLine2,
    city: user.address.city,
    state: user.address.state,
    zip: user.address.zipCode,
    country: user.address.country
  }
});

export const toOrderRequest = (
  details: ShippingDetails,
  card: CreditCardData,
  nameOnCard: string
) => ({
  email: details.email,
  shippingMethod: details.shippingMethod,
  shippingAddress: {
    firstName: details.firstName,
    lastName: details.lastName,
    addressLine1: details.address.addressLine1,
    addressLine2: details.address.addressLine2,
    city: details.address.city,
    state: details.address.state,
    zip: details.address.zipCode,
    country: details.address.country
  },
  payment: {
    nameOnCard,
    cardNumber: card.cardNumber,
    expiry: `${card.expirationDate.month}/${card.expirationDate.year}`,
    cvc: card.cvvNumber
  }
});

export class ShopApi {
  constructor(private readonly rest: RestClient) {}

  /** The same API, signed in with a token from register or login. */
  as(token: string): ShopApi {
    return new ShopApi(this.rest.withToken(token));
  }

  async register(user: UserData): Promise<AuthResult> {
    return expectStatus(
      await this.rest.post('/api/auth/register', toRegistration(user)),
      201
    );
  }

  async login(email: string, password: string): Promise<AuthResult> {
    return expectStatus(
      await this.rest.post('/api/auth/login', { email, password }),
      200
    );
  }

  async product(slug: string): Promise<Product> {
    return expectStatus(await this.rest.get(`/api/products/${slug}`), 200);
  }

  async cart(): Promise<Cart> {
    return expectStatus(await this.rest.get('/api/cart'), 200);
  }

  async addToCart(productId: number, quantity: number): Promise<Cart> {
    return expectStatus(
      await this.rest.post('/api/cart/items', { productId, quantity }),
      201
    );
  }

  async placeOrder(
    details: ShippingDetails,
    card: CreditCardData,
    nameOnCard: string
  ): Promise<Order> {
    const body = toOrderRequest(details, card, nameOnCard);
    return expectStatus(await this.rest.post('/api/orders', body), 201);
  }

  async orders(): Promise<readonly Order[]> {
    return expectStatus(await this.rest.get('/api/orders'), 200);
  }
}
