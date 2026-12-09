import {
  expect,
  type BrowserContext,
  type Locator,
  type Page
} from '@playwright/test';
import { BasePage } from './BasePage';

export class OrderConfirmationPage extends BasePage {
  protected readonly URL = '/order/';
  protected readonly TITLE = 'Order';

  private readonly heading: Locator;
  private readonly orderNumber: Locator;
  private readonly orderEmail: Locator;
  private readonly total: Locator;
  private readonly paidWith: Locator;
  private readonly itemRows: Locator;

  constructor(page: Page, context: BrowserContext) {
    super(page, context);
    this.heading = page.getByRole('heading', { level: 1 });
    this.orderNumber = page.getByTestId('order-number');
    this.orderEmail = page.getByTestId('order-email');
    this.total = page.getByTestId('total');
    this.paidWith = page.getByTestId('paid-with');
    this.itemRows = page
      .getByRole('table', { name: 'Items ordered' })
      .locator('tbody tr');
  }

  override async assertUrl(): Promise<void> {
    await expect(this.page).toHaveURL(/\/order\/DS-\d{6}$/);
  }

  /** Waits for the confirmation and returns the order number, such as 'DS-000042'. */
  async getOrderNumber(): Promise<string> {
    await expect(this.heading).toHaveText('Thank you for your order');
    await expect(this.orderNumber).toHaveText(/^DS-\d{6}$/);
    return this.orderNumber.innerText();
  }

  async assertOrder(expected: {
    email: string;
    total: string;
    cardBrand: string;
    cardLast4: string;
    items: readonly string[];
  }): Promise<void> {
    await expect(this.orderEmail).toHaveText(expected.email);
    await expect(this.total).toHaveText(expected.total);
    await expect(this.paidWith).toHaveText(
      `Paid with ${expected.cardBrand} ending ${expected.cardLast4}`
    );
    await expect(this.itemRows.locator('td:first-child')).toHaveText([
      ...expected.items
    ]);
  }
}
