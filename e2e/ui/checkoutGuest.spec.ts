import test, { expect } from '@helpers/BaseTest';
import { CREDIT_CARD_PROVIDERS, USER_TYPE } from '@datatypes/enums';
import { getRandomCreditCard } from '@helpers/randomDataGenerator';
import { PRODUCTS } from '@testdata/Products';
import {
  fullName,
  getUserData,
  shippingDetailsFor
} from '@testdata/UsersAndCCards';

const { trailRunner, oxfordShirt, canvasLowTop } = PRODUCTS;

test.describe('Guest checkout', () => {
  test('a guest finds two products, pays by Visa and gets an order', async ({
    onHomePage,
    onSearchPage,
    onProductPage,
    onCartPage,
    onCheckoutPage,
    onPaymentPage,
    onOrderConfirmationPage,
    db
  }) => {
    const guest = getUserData(USER_TYPE.randomFemaleUser);

    await onHomePage.navigateToHomePage();
    await onHomePage.inHeader.searchFor('shoes');
    await onSearchPage.clickOnSearchResultItemByName(trailRunner.name);
    await onProductPage.addToCart(1);
    await onProductPage.assertAddedToCart(trailRunner.name);

    await onProductPage.navigateToProductPage(oxfordShirt.slug);
    await onProductPage.addToCart(2);
    await onProductPage.inHeader.assertCartCount(3);

    await onProductPage.inHeader.clickOnShopBagIcon();
    await onCartPage.assertLine(trailRunner.name, 1, '$89.00');
    await onCartPage.assertLine(oxfordShirt.name, 2, '$79.00');
    await onCartPage.assertSubtotal('$168.00');
    await onCartPage.proceedToCheckout();

    await onCheckoutPage.fillShippingDetails(
      shippingDetailsFor(guest, 'standard')
    );
    await onCheckoutPage.continueToPayment();

    await onPaymentPage.assertTotals({
      subtotal: '$168.00',
      shipping: 'Free',
      total: '$168.00'
    });
    await onPaymentPage.assertShipTo(guest.address.addressLine1);
    await onPaymentPage.payWith(guest.creditCardInfo, fullName(guest));

    const orderNumber = await onOrderConfirmationPage.getOrderNumber();
    await onOrderConfirmationPage.assertUrl();
    await onOrderConfirmationPage.assertOrder({
      email: guest.email,
      total: '$168.00',
      cardBrand: 'Visa',
      cardLast4: guest.creditCardInfo.cardNumber.slice(-4),
      items: [trailRunner.name, oxfordShirt.name]
    });
    await onOrderConfirmationPage.inHeader.assertCartCount(0);

    expect(db.findOrder(orderNumber)).toMatchObject({
      email: guest.email,
      userId: null,
      shippingMethod: 'standard',
      subtotalCents: 16800,
      shippingCents: 0,
      totalCents: 16800,
      status: 'paid',
      items: [
        { name: trailRunner.name, quantity: 1, unitPriceCents: 8900 },
        { name: oxfordShirt.name, quantity: 2, unitPriceCents: 3950 }
      ]
    });
  });

  test('express shipping is charged under $100, paid by American Express', async ({
    onProductPage,
    onCheckoutPage,
    onPaymentPage,
    onOrderConfirmationPage
  }) => {
    const guest = getUserData(USER_TYPE.randomMaleUser);
    const amex = getRandomCreditCard(CREDIT_CARD_PROVIDERS.AmericanExpress);

    await onProductPage.navigateToProductPage(canvasLowTop.slug);
    await onProductPage.addToCart(1);
    await onCheckoutPage.navigateToCheckoutPage();
    await onCheckoutPage.assertShippingPrice('standard', '$4.99');
    await onCheckoutPage.assertShippingPrice('express', '$14.99');
    await onCheckoutPage.fillShippingDetails(
      shippingDetailsFor(guest, 'express')
    );
    await onCheckoutPage.continueToPayment();

    await onPaymentPage.assertTotals({
      subtotal: '$54.00',
      shipping: '$14.99',
      total: '$68.99'
    });
    await onPaymentPage.payWith(amex, fullName(guest));

    await onOrderConfirmationPage.getOrderNumber();
    await onOrderConfirmationPage.assertOrder({
      email: guest.email,
      total: '$68.99',
      cardBrand: 'American Express',
      cardLast4: amex.cardNumber.slice(-4),
      items: [canvasLowTop.name]
    });
  });

  test('the shipping form lists every missing field', async ({
    onProductPage,
    onCheckoutPage
  }) => {
    await onProductPage.navigateToProductPage(PRODUCTS.toteBag.slug);
    await onProductPage.addToCart(1);
    await onCheckoutPage.navigateToCheckoutPage();
    await onCheckoutPage.continueToPayment();

    await onCheckoutPage.assertUrl();
    await onCheckoutPage.assertErrors([
      'Enter an email address',
      'Enter a first name',
      'Enter a last name',
      'Enter a street address',
      'Enter a city',
      'Enter a state or region',
      'Enter a ZIP or postal code'
    ]);
  });
});
