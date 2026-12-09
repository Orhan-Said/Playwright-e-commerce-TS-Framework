// Tests that set up state through the API and check it in the browser, and
// the other way round.
import test, { expect } from '@helpers/BaseTest';
import { useApiSession } from '@helpers/BrowserSession';
import { PRODUCTS } from '@testdata/Products';
import { fullName, shippingDetailsFor } from '@testdata/UsersAndCCards';

const { leatherDerby, toteBag } = PRODUCTS;

test.describe('API setup, UI checks', () => {
  test('a cart filled through the API checks out in the browser', async ({
    shopper,
    shopApi,
    graphql,
    context,
    baseURL,
    onCartPage,
    onCheckoutPage,
    onPaymentPage,
    onOrderConfirmationPage,
    db
  }) => {
    const api = shopApi.as(shopper.token);
    await api.addToCart(leatherDerby.id, 1);
    await api.addToCart(toteBag.id, 3);
    await useApiSession(context, baseURL ?? '', shopper.token);

    await onCartPage.navigateToCartPage();
    await onCartPage.inHeader.assertSignedIn();
    await onCartPage.assertLine(leatherDerby.name, 1, '$129.00');
    await onCartPage.assertLine(toteBag.name, 3, '$75.00');
    await onCartPage.assertSubtotal('$204.00');
    await onCartPage.proceedToCheckout();

    await onCheckoutPage.assertPrefilled(shippingDetailsFor(shopper.user));
    await onCheckoutPage.continueToPayment();
    await onPaymentPage.payWith(
      shopper.user.creditCardInfo,
      fullName(shopper.user)
    );
    const orderNumber = await onOrderConfirmationPage.getOrderNumber();

    // The same order through REST, GraphQL and the database.
    const orders = await api.orders();
    expect(orders.map(o => o.number)).toEqual([orderNumber]);
    expect(orders[0].totalCents).toBe(20400);
    const { me } = await graphql
      .withToken(shopper.token)
      .query<{ me: { orders: { number: string; totalCents: number }[] } }>(
        '{ me { orders { number totalCents } } }'
      );
    expect(me.orders).toEqual([{ number: orderNumber, totalCents: 20400 }]);
    expect(db.findOrder(orderNumber)?.userId).toBe(
      db.findUser(shopper.user.email)?.id
    );
    expect((await api.cart()).itemCount).toBe(0);
  });

  test('an order placed through the API shows in the account page', async ({
    shopper,
    shopApi,
    context,
    baseURL,
    onAccountPage
  }) => {
    const api = shopApi.as(shopper.token);
    await api.addToCart(toteBag.id, 1);
    const order = await api.placeOrder(
      shippingDetailsFor(shopper.user, 'express'),
      shopper.user.creditCardInfo,
      fullName(shopper.user)
    );

    await useApiSession(context, baseURL ?? '', shopper.token);
    await onAccountPage.navigateToAccountPage();
    await onAccountPage.assertSignedInAs(shopper.user.email);
    await onAccountPage.assertOrderListed(order.number, '$39.99');
  });
});
