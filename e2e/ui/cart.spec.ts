import test, { expect } from '@helpers/BaseTest';
import { PRODUCTS } from '@testdata/Products';

const { trailRunner, knitRunning, toteBag } = PRODUCTS;

test.describe('Cart', () => {
  test('starts empty, with no way to check out', async ({ onCartPage }) => {
    await onCartPage.navigateToCartPage();
    await onCartPage.assertEmpty();
  });

  test('checkout with an empty cart goes back to the cart', async ({
    page,
    onCartPage
  }) => {
    await page.goto('/checkout');
    await onCartPage.assertUrl();
    await onCartPage.assertEmpty();
  });

  test('changing a quantity updates the line, subtotal and header', async ({
    onProductPage,
    onCartPage
  }) => {
    await onProductPage.navigateToProductPage(trailRunner.slug);
    await onProductPage.addToCart(1);
    await onCartPage.navigateToCartPage();
    await onCartPage.assertLine(trailRunner.name, 1, '$89.00');

    await onCartPage.updateQuantity(trailRunner.name, 3);
    await onCartPage.assertStatusMessage(
      `Updated quantity for ${trailRunner.name}`
    );
    await onCartPage.assertLine(trailRunner.name, 3, '$267.00');
    await onCartPage.assertSubtotal('$267.00');
    await onCartPage.assertItemCount(3);
    await onCartPage.inHeader.assertCartCount(3);
  });

  test('a quantity above stock is refused and the old one kept', async ({
    onProductPage,
    onCartPage
  }) => {
    await onProductPage.navigateToProductPage(knitRunning.slug);
    await onProductPage.addToCart(2);
    await onCartPage.navigateToCartPage();

    await onCartPage.updateQuantity(knitRunning.name, 5);
    await onCartPage.assertErrorMessage('Only 3 left in stock');
    await onCartPage.assertLine(knitRunning.name, 2, '$198.00');
  });

  test('removing the last line empties the cart', async ({
    onProductPage,
    onCartPage
  }) => {
    await onProductPage.navigateToProductPage(toteBag.slug);
    await onProductPage.addToCart(1);
    await onCartPage.navigateToCartPage();
    await onCartPage.removeItem(toteBag.name);
    await onCartPage.assertStatusMessage(
      `Removed ${toteBag.name} from your cart`
    );
    await onCartPage.assertEmpty();
    await onCartPage.inHeader.assertCartCount(0);
  });

  test('lists lines in catalogue order with a combined subtotal', async ({
    onProductPage,
    onCartPage
  }) => {
    for (const product of [toteBag, trailRunner]) {
      await onProductPage.navigateToProductPage(product.slug);
      await onProductPage.addToCart(1);
    }
    await onCartPage.navigateToCartPage();
    await onCartPage.assertProductNames([trailRunner.name, toteBag.name]);
    await onCartPage.assertSubtotal('$114.00');
  });

  test('a guest cart is kept after signing in', async ({
    shopper,
    onProductPage,
    onLoginPage,
    onCartPage
  }) => {
    await onProductPage.navigateToProductPage(toteBag.slug);
    await onProductPage.addToCart(2);
    await onLoginPage.navigateToLoginPage();
    await onLoginPage.login(shopper.user.email, shopper.user.password);
    await onLoginPage.inHeader.assertSignedIn();

    await onCartPage.navigateToCartPage();
    await onCartPage.assertLine(toteBag.name, 2, '$50.00');
  });

  test('two browsers do not share a cart', async ({
    browser,
    onProductPage,
    baseURL
  }) => {
    await onProductPage.navigateToProductPage(toteBag.slug);
    await onProductPage.addToCart(1);

    const other = await browser.newContext({ baseURL });
    try {
      const page = await other.newPage();
      await page.goto('/cart');
      await expect(page.getByText('Your cart is empty.')).toBeVisible();
    } finally {
      await other.close();
    }
  });
});
