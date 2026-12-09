import test from '@helpers/BaseTest';
import { PRODUCTS } from '@testdata/Products';

test.describe('Product page', () => {
  test('shows name, price and stock', async ({ onProductPage }) => {
    await onProductPage.navigateToProductPage(PRODUCTS.trailRunner.slug);
    await onProductPage.assertProduct(
      PRODUCTS.trailRunner.name,
      PRODUCTS.trailRunner.price
    );
    await onProductPage.assertStockStatus('In stock');
    await onProductPage.assertTitle();
  });

  test('warns when stock is low', async ({ onProductPage }) => {
    await onProductPage.navigateToProductPage(PRODUCTS.knitRunning.slug);
    await onProductPage.assertStockStatus('Only 3 left');
  });

  test('cannot add an out-of-stock product', async ({ onProductPage }) => {
    await onProductPage.navigateToProductPage(PRODUCTS.wovenSandals.slug);
    await onProductPage.assertStockStatus('Out of stock');
    await onProductPage.assertAddToCartDisabled();
  });

  test('adding updates the cart count in the header', async ({
    onProductPage
  }) => {
    await onProductPage.navigateToProductPage(PRODUCTS.toteBag.slug);
    await onProductPage.inHeader.assertCartCount(0);
    await onProductPage.addToCart(2);
    await onProductPage.assertAddedToCart(PRODUCTS.toteBag.name, 2);
    await onProductPage.inHeader.assertCartCount(2);
  });

  test('refuses more than the stock', async ({ onProductPage }) => {
    await onProductPage.navigateToProductPage(PRODUCTS.knitRunning.slug);
    await onProductPage.addToCart(4);
    await onProductPage.assertErrorMessage('Only 3 left in stock');
    await onProductPage.inHeader.assertCartCount(0);
  });

  test('the footer lists the accepted cards', async ({ onHomePage }) => {
    await onHomePage.navigateToHomePage();
    await onHomePage.assertLoaded();
    await onHomePage.inFooter.assertAcceptedCards([
      'Visa',
      'Mastercard',
      'American Express',
      'Discover'
    ]);
  });
});
