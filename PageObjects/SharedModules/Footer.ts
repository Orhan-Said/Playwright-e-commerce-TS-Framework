import {
  expect,
  type BrowserContext,
  type Locator,
  type Page
} from '@playwright/test';
import { WebActionsHelper } from '@helpers/WebActionsHelper';

export class Footer extends WebActionsHelper {
  private readonly cardIcons: Locator;

  constructor(page: Page, context: BrowserContext) {
    super(page, context);
    this.cardIcons = page
      .getByRole('contentinfo')
      .getByRole('list', { name: 'Accepted cards' })
      .getByRole('img');
  }

  /** Checks the footer shows exactly these card brands, in this order. */
  async assertAcceptedCards(names: readonly string[]): Promise<void> {
    await expect(this.cardIcons).toHaveCount(names.length);
    for (const [index, name] of names.entries()) {
      await expect(this.cardIcons.nth(index)).toHaveAccessibleName(name);
    }
  }
}
