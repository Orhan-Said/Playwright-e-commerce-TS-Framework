import {
  expect,
  type BrowserContext,
  type Locator,
  type Page
} from '@playwright/test';
import { BasePage } from './BasePage';

export class HomePage extends BasePage {
  protected readonly URL = '/';
  protected readonly TITLE = 'Home';

  private readonly heading: Locator;
  private readonly productLinks: Locator;

  constructor(page: Page, context: BrowserContext) {
    super(page, context);
    this.heading = page.getByRole('heading', { level: 1 });
    this.productLinks = page
      .getByRole('list', { name: 'Products' })
      .getByRole('link');
  }

  async navigateToHomePage(): Promise<void> {
    await this.open();
  }

  async assertLoaded(): Promise<void> {
    await expect(this.heading).toHaveText('Demo Shop');
    await expect(this.productLinks).toHaveCount(8);
  }

  async openProduct(name: string): Promise<void> {
    await this.click(this.productLinks.filter({ hasText: name }));
  }
}
