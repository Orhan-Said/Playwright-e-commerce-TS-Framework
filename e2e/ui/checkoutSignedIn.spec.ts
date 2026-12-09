import test, { expect } from '@helpers/BaseTest';
import { CREDIT_CARD_PROVIDERS, USER_TYPE } from '@datatypes/enums';
import { PRODUCTS } from '@testdata/Products';
import {
  fullName,
  getPredefinedCreditCard,
  getUserData,
  shippingDetailsFor
} from '@testdata/UsersAndCCards';

test.describe('Signed-in checkout', () => {
  test('the predefined shopper signs in, checks out with saved details and sees the order', async ({
    page,
    onLoginPage,
    onProductPage,
    onCartPage,
    onCheckoutPage,
    onPaymentPage,
    onOrderConfirmationPage,
    onAccountPage,
    db
  }) => {
    const shopper = getUserData(USER_TYPE.testUser);
    const card = getPredefinedCreditCard(CREDIT_CARD_PROVIDERS.MasterCard);

    await onLoginPage.navigateToLoginPage();
    await onLoginPage.login(shopper.email, shopper.password);
    await onAccountPage.assertSignedInAs(shopper.email);

    await onProductPage.navigateToProductPage(PRODUCTS.leatherDerby.slug);
    await onProductPage.addToCart(1);
    await onCartPage.navigateToCartPage();
    await onCartPage.proceedToCheckout();

    await onCheckoutPage.assertPrefilled(shippingDetailsFor(shopper));
    await onCheckoutPage.continueToPayment();
    await onPaymentPage.assertTotals({
      subtotal: '$129.00',
      shipping: 'Free',
      total: '$129.00'
    });
    await onPaymentPage.payWith(card, fullName(shopper));

    const orderNumber = await onOrderConfirmationPage.getOrderNumber();
    await onOrderConfirmationPage.assertOrder({
      email: shopper.email,
      total: '$129.00',
      cardBrand: 'Mastercard',
      cardLast4: card.cardNumber.slice(-4),
      items: [PRODUCTS.leatherDerby.name]
    });

    await page.getByRole('link', { name: 'View your orders' }).click();
    await onAccountPage.assertOrderListed(orderNumber, '$129.00');
    expect(db.findOrder(orderNumber)?.userId).toBe(
      db.findUser(shopper.email)?.id
    );
  });

  test('a new shopper signs in through the form and their order is tied to them', async ({
    shopper,
    onLoginPage,
    onProductPage,
    onCheckoutPage,
    onPaymentPage,
    onOrderConfirmationPage,
    onAccountPage
  }) => {
    await onLoginPage.navigateToLoginPage();
    await onLoginPage.login(shopper.user.email, shopper.user.password);
    await onProductPage.navigateToProductPage(PRODUCTS.oxfordShirt.slug);
    await onProductPage.addToCart(1);

    await onCheckoutPage.navigateToCheckoutPage();
    await onCheckoutPage.assertPrefilled(shippingDetailsFor(shopper.user));
    await onCheckoutPage.continueToPayment();
    await onPaymentPage.assertTotals({
      subtotal: '$39.50',
      shipping: '$4.99',
      total: '$44.49'
    });
    await onPaymentPage.payWith(
      shopper.user.creditCardInfo,
      fullName(shopper.user)
    );

    const orderNumber = await onOrderConfirmationPage.getOrderNumber();
    await onAccountPage.navigateToAccountPage();
    await onAccountPage.assertOrderListed(orderNumber, '$44.49');
  });
});
