import {
  expect,
  type BrowserContext,
  type Locator,
  type Page
} from '@playwright/test';
import { BasePage } from './BasePage';

export class AccountPage extends BasePage {
  protected readonly URL = '/account';
  protected readonly TITLE = 'Your account';

  private readonly accountEmail: Locator;
  private readonly orderRows: Locator;
  private readonly signOutButton: Locator;

  constructor(page: Page, context: BrowserContext) {
    super(page, context);
    this.accountEmail = page.getByTestId('account-email');
    this.orderRows = page
      .getByRole('table', { name: 'Order history' })
      .locator('tbody tr');
    this.signOutButton = page.getByRole('button', { name: 'Sign out' });
  }

  async navigateToAccountPage(): Promise<void> {
    await this.open();
  }

  async assertSignedInAs(email: string): Promise<void> {
    await expect(this.accountEmail).toHaveText(email);
  }

  async assertOrderListed(orderNumber: string, total: string): Promise<void> {
    const row = this.orderRows.filter({
      has: this.page.getByRole('link', { name: orderNumber, exact: true })
    });
    await expect(row).toHaveCount(1);
    await expect(row.getByRole('cell').nth(3)).toHaveText(total);
  }

  async signOut(): Promise<void> {
    await this.click(this.signOutButton);
  }
}
