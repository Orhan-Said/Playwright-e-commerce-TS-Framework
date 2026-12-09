import test from '@helpers/BaseTest';
import { CREDIT_CARD_PROVIDERS } from '@datatypes/enums';
import type { CreditCardData } from '@datatypes/CustomDataTypes';
import { useApiSession } from '@helpers/BrowserSession';
import { getRandomCreditCard } from '@helpers/randomDataGenerator';
import { DECLINED_TEST_CARD } from '@testdata/PredefinedData';
import { PRODUCTS } from '@testdata/Products';
import { fullName } from '@testdata/UsersAndCCards';

// Each test starts on the payment step with one tote bag in the cart. The cart
// is filled through the API and the session handed to the browser, which is
// faster than clicking there and not what these tests are about.
test.beforeEach(
  async ({ shopper, shopApi, context, baseURL, onCheckoutPage }) => {
    await shopApi.as(shopper.token).addToCart(PRODUCTS.toteBag.id, 1);
    await useApiSession(context, baseURL ?? '', shopper.token);
    await onCheckoutPage.navigateToCheckoutPage();
    await onCheckoutPage.continueToPayment();
  }
);

const visa = (): CreditCardData =>
  getRandomCreditCard(CREDIT_CARD_PROVIDERS.Visa);

const REFUSALS: readonly {
  name: string;
  card: () => CreditCardData;
  message: string;
}[] = [
  {
    name: 'a number that fails the Luhn check',
    card: () => ({ ...visa(), cardNumber: '4111111111111112' }),
    message: 'Card number is not valid'
  },
  {
    name: 'an expired card',
    card: () => ({ ...visa(), expirationDate: { month: '11', year: '25' } }),
    message: 'Card has expired'
  },
  {
    name: 'an American Express card with a 3-digit code',
    card: () => ({
      ...getRandomCreditCard(CREDIT_CARD_PROVIDERS.AmericanExpress),
      cvvNumber: '123'
    }),
    message: 'Security code must be 4 digits'
  },
  {
    name: 'a brand the shop does not take (JCB)',
    card: () => getRandomCreditCard(CREDIT_CARD_PROVIDERS.JCB),
    message: 'We do not accept this card type'
  }
];

test.describe('Payment step', () => {
  for (const refusal of REFUSALS) {
    test(`refuses ${refusal.name}`, async ({ shopper, onPaymentPage, db }) => {
      await onPaymentPage.payWith(refusal.card(), fullName(shopper.user));
      await onPaymentPage.assertPaymentRefused(refusal.message);
      test.expect(db.countOrdersByEmail(shopper.user.email)).toBe(0);
    });
  }

  test('a declined card can be retried with another card', async ({
    shopper,
    onPaymentPage,
    onOrderConfirmationPage,
    db
  }) => {
    await onPaymentPage.payWith(
      { ...visa(), cardNumber: DECLINED_TEST_CARD },
      'Pat Doe'
    );
    await onPaymentPage.assertPaymentRefused('Card was declined');
    test.expect(db.countOrdersByEmail(shopper.user.email)).toBe(0);

    await onPaymentPage.payWith(visa(), 'Pat Doe');
    await onOrderConfirmationPage.getOrderNumber();
    test.expect(db.countOrdersByEmail(shopper.user.email)).toBe(1);
  });
});
