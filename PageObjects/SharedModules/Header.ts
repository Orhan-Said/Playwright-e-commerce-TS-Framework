import {
  expect,
  type BrowserContext,
  type Locator,
  type Page
} from '@playwright/test';
import { WebActionsHelper } from '@helpers/WebActionsHelper';

export class Header extends WebActionsHelper {
  private readonly logoIcon: Locator;
  private readonly searchIcon: Locator;
  private readonly searchInputField: Locator;
  private readonly searchModalCloseIcon: Locator;
  private readonly shopBagIcon: Locator;
  private readonly cartCount: Locator;
  private readonly signInLink: Locator;
  private readonly accountLink: Locator;
  private readonly categories: Locator;

  constructor(page: Page, context: BrowserContext) {
    super(page, context);
    const header = page.getByRole('banner');
    this.logoIcon = header.getByRole('link', { name: 'Demo Shop home' });
    this.searchIcon = header.getByRole('button', { name: 'Open search' });
    this.searchInputField = header.getByRole('searchbox', {
      name: 'Search products'
    });
    this.searchModalCloseIcon = header.getByRole('button', {
      name: 'Close search'
    });
    this.shopBagIcon = header.getByRole('link', { name: /^Cart, \d+ items?$/ });
    this.cartCount = header.locator('.cart-count');
    this.signInLink = header.getByRole('link', { name: 'Sign in', exact: true });
    this.accountLink = header.getByRole('link', { name: 'Account', exact: true });
    this.categories = header.getByRole('navigation', { name: 'Categories' });
  }

  async clickOnLogoIcon(): Promise<void> {
    await this.click(this.logoIcon);
  }

  async clickOnSearchIcon(): Promise<void> {
    await this.click(this.searchIcon);
  }

  async setValueToSearchInputField(value: string, delayMs = 0): Promise<void> {
    await this.enterValue(this.searchInputField, value, {
      pressEnter: true,
      delayMs
    });
  }

  async clickOnSearchModalCloseIcon(): Promise<void> {
    await this.click(this.searchModalCloseIcon);
  }

  /** Opens the search box, types the term and submits it. */
  async searchFor(term: string, delayMs = 0): Promise<void> {
    await this.clickOnSearchIcon();
    await this.setValueToSearchInputField(term, delayMs);
  }

  async assertSearchBoxHidden(): Promise<void> {
    await expect(this.searchInputField).toBeHidden();
  }

  async clickOnShopBagIcon(): Promise<void> {
    await this.click(this.shopBagIcon);
  }

  async clickOnUserIcon(): Promise<void> {
    await this.click(this.signInLink.or(this.accountLink));
  }

  async clickOnCategoryLink(
    name: 'Men' | 'Women' | 'Accessories'
  ): Promise<void> {
    await this.click(this.categories.getByRole('link', { name, exact: true }));
  }

  async clickOnMenPLPLink(): Promise<void> {
    await this.clickOnCategoryLink('Men');
  }

  async clickOnWomenPLPLink(): Promise<void> {
    await this.clickOnCategoryLink('Women');
  }

  async assertCartCount(count: number): Promise<void> {
    await expect(this.cartCount).toHaveText(String(count));
  }

  async assertSignedIn(): Promise<void> {
    await expect(this.accountLink).toBeVisible();
    await expect(this.signInLink).toBeHidden();
  }

  async assertSignedOut(): Promise<void> {
    await expect(this.signInLink).toBeVisible();
    await expect(this.accountLink).toBeHidden();
  }
}
