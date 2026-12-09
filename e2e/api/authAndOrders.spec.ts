import test, { expect } from '@helpers/BaseTest';
import { toOrderRequest } from '@helpers/ApiHelpers/ShopApi';
import type { ApiError, ApiUser, Order } from '@helpers/ApiHelpers/shopTypes';
import { CREDIT_CARD_PROVIDERS, USER_TYPE } from '@datatypes/enums';
import { getRandomCreditCard } from '@helpers/randomDataGenerator';
import { DECLINED_TEST_CARD } from '@testdata/PredefinedData';
import { PRODUCTS } from '@testdata/Products';
import {
  getUserData,
  shippingDetailsFor as shippingFor
} from '@testdata/UsersAndCCards';

test.describe('Auth API', () => {
  test('registers a new shopper and signs in with a token', async ({
    rest,
    db
  }) => {
    const user = getUserData(USER_TYPE.randomFemaleUser);
    const res = await rest.post<{ token: string; user: ApiUser }>(
      '/api/auth/register',
      {
        email: user.email,
        password: user.password,
        firstName: user.firstName,
        lastName: user.lastName
      }
    );
    expect(res.status).toBe(201);
    expect(res.body.user.email).toBe(user.email);

    const me = await rest.withToken(res.body.token).get<ApiUser>('/api/auth/me');
    expect(me.body).toMatchObject({
      email: user.email,
      firstName: user.firstName
    });
    expect(db.findUser(user.email)?.lastName).toBe(user.lastName);
  });

  test('refuses a second account with the same email', async ({
    rest,
    shopper
  }) => {
    const res = await rest.post<ApiError>('/api/auth/register', {
      email: shopper.user.email.toUpperCase(),
      password: 'another-password',
      firstName: 'Other',
      lastName: 'Person'
    });
    expect(res.status).toBe(409);
    expect(res.body.error).toBe('email_taken');
  });

  test('validates the registration fields', async ({ rest }) => {
    const res = await rest.post<ApiError>('/api/auth/register', {
      email: 'not-an-email',
      password: 'short'
    });
    expect(res.status).toBe(400);
    expect(res.body.errors).toEqual({
      email: 'Enter a valid email address',
      password: 'Use at least 8 characters',
      firstName: 'Enter a first name',
      lastName: 'Enter a last name'
    });
  });

  test('a wrong password is 401 and /me without a token is 401', async ({
    rest
  }) => {
    const user = getUserData(USER_TYPE.testUser);
    const wrong = await rest.post<ApiError>('/api/auth/login', {
      email: user.email,
      password: `${user.password}x`
    });
    expect(wrong.status).toBe(401);
    expect(wrong.body.error).toBe('invalid_credentials');
    expect((await rest.get('/api/auth/me')).status).toBe(401);
  });

  test('the predefined shopper can sign in with the decrypted password', async ({
    shopApi
  }) => {
    const user = getUserData(USER_TYPE.testUser);
    const { user: apiUser } = await shopApi.login(user.email, user.password);
    expect(apiUser).toMatchObject({
      email: user.email,
      firstName: 'Test',
      lastName: 'User'
    });
  });
});

test.describe('Orders API', () => {
  test('a signed-in shopper orders and sees the order in their history', async ({
    shopApi,
    shopper,
    db
  }) => {
    const api = shopApi.as(shopper.token);
    await api.addToCart(PRODUCTS.leatherDerby.id, 1);
    const card = getRandomCreditCard(CREDIT_CARD_PROVIDERS.AmericanExpress);

    const order = await api.placeOrder(
      shippingFor(shopper.user, 'standard'),
      card,
      `${shopper.user.firstName} ${shopper.user.lastName}`
    );

    expect(order).toMatchObject({
      email: shopper.user.email,
      subtotalCents: 12900,
      shippingCents: 0,
      totalCents: 12900,
      cardBrand: 'American Express',
      cardLast4: card.cardNumber.slice(-4),
      status: 'paid'
    });
    expect((await api.orders()).map(o => o.number)).toContain(order.number);
    expect((await api.cart()).itemCount).toBe(0);
    expect(db.findOrder(order.number)?.totalCents).toBe(12900);
  });

  test('a guest can order, and only that guest can read the order', async ({
    rest,
    shopApi,
    playwright,
    baseURL
  }) => {
    const guest = getUserData(USER_TYPE.randomMaleUser);
    await shopApi.addToCart(PRODUCTS.toteBag.id, 2);
    const order = await shopApi.placeOrder(
      shippingFor(guest, 'express'),
      guest.creditCardInfo,
      guest.firstName
    );
    expect(order.totalCents).toBe(2 * 2500 + 1499);

    expect((await rest.get<Order>(`/api/orders/${order.number}`)).status).toBe(
      200
    );
    const stranger = await playwright.request.newContext({ baseURL });
    try {
      expect((await stranger.get(`/api/orders/${order.number}`)).status()).toBe(
        404
      );
    } finally {
      await stranger.dispose();
    }
  });

  test('payment problems are 402 with a code, and no order is written', async ({
    rest,
    db
  }) => {
    const guest = getUserData(USER_TYPE.randomFemaleUser);
    await rest.post('/api/cart/items', {
      productId: PRODUCTS.oxfordShirt.id,
      quantity: 1
    });
    const shipping = shippingFor(guest, 'standard');
    const valid = getRandomCreditCard();

    const cases: readonly [string, typeof valid][] = [
      ['card_declined', { ...valid, cardNumber: DECLINED_TEST_CARD }],
      ['invalid_number', { ...valid, cardNumber: '4111111111111112' }],
      ['expired_card', { ...valid, expirationDate: { month: '01', year: '20' } }],
      ['invalid_cvc', { ...valid, cvvNumber: '12' }]
    ];
    for (const [code, card] of cases) {
      const res = await rest.post<ApiError>(
        '/api/orders',
        toOrderRequest(shipping, card, 'A B')
      );
      expect(res.status, code).toBe(402);
      expect(res.body.error).toBe(code);
    }
    expect(db.countOrdersByEmail(guest.email)).toBe(0);
  });

  test('an empty cart cannot be ordered and bad shipping details are 422', async ({
    rest
  }) => {
    const guest = getUserData(USER_TYPE.randomFemaleUser);
    const request = toOrderRequest(
      shippingFor(guest, 'standard'),
      guest.creditCardInfo,
      'A'
    );
    const empty = await rest.post<ApiError>('/api/orders', request);
    expect(empty.status).toBe(400);
    expect(empty.body.error).toBe('empty_cart');

    await rest.post('/api/cart/items', {
      productId: PRODUCTS.toteBag.id,
      quantity: 1
    });
    const invalid = await rest.post<ApiError>('/api/orders', {
      ...request,
      email: 'nope',
      shippingAddress: { ...request.shippingAddress, city: '' }
    });
    expect(invalid.status).toBe(422);
    expect(invalid.body.errors).toEqual({
      email: 'Enter a valid email address',
      city: 'Enter a city'
    });
  });

  test('order history needs a signed-in shopper', async ({ rest }) => {
    const res = await rest.get<ApiError>('/api/orders');
    expect(res.status).toBe(401);
  });
});
