import {
  expect,
  type BrowserContext,
  type Locator,
  type Page
} from '@playwright/test';
import { BasePage } from './BasePage';

export class CartPage extends BasePage {
  protected readonly URL = '/cart';
  protected readonly TITLE = 'Your cart';

  private readonly rows: Locator;
  private readonly subtotal: Locator;
  private readonly itemCount: Locator;
  private readonly emptyMessage: Locator;
  private readonly checkoutLink: Locator;

  constructor(page: Page, context: BrowserContext) {
    super(page, context);
    this.rows = page.locator('tr.cart-item');
    this.subtotal = page.getByTestId('cart-subtotal');
    this.itemCount = page.getByTestId('cart-item-count');
    this.emptyMessage = page.getByText('Your cart is empty.');
    this.checkoutLink = page.getByRole('link', { name: 'Checkout', exact: true });
  }

  private row(name: string): Locator {
    return this.rows.filter({
      has: this.page.getByRole('link', { name, exact: true })
    });
  }

  async navigateToCartPage(): Promise<void> {
    await this.open();
  }

  async assertLine(
    name: string,
    quantity: number,
    lineTotal: string
  ): Promise<void> {
    const row = this.row(name);
    await expect(row.getByLabel(`Quantity for ${name}`)).toHaveValue(
      String(quantity)
    );
    await expect(row.locator('.line-total')).toHaveText(lineTotal);
  }

  async assertProductNames(names: readonly string[]): Promise<void> {
    await expect(this.rows.getByRole('link')).toHaveText([...names]);
  }

  async updateQuantity(name: string, quantity: number): Promise<void> {
    const row = this.row(name);
    await this.enterValue(
      row.getByLabel(`Quantity for ${name}`),
      String(quantity)
    );
    await this.click(row.getByRole('button', { name: 'Update' }));
  }

  async removeItem(name: string): Promise<void> {
    await this.click(this.page.getByRole('button', { name: `Remove ${name}` }));
  }

  async assertSubtotal(amount: string): Promise<void> {
    await expect(this.subtotal).toHaveText(amount);
  }

  async assertItemCount(count: number): Promise<void> {
    await expect(this.itemCount).toHaveText(String(count));
  }

  async assertEmpty(): Promise<void> {
    await expect(this.emptyMessage).toBeVisible();
    await expect(this.rows).toHaveCount(0);
    await expect(this.checkoutLink).toBeHidden();
  }

  async proceedToCheckout(): Promise<void> {
    await this.click(this.checkoutLink);
  }
}
