import {
  expect,
  type BrowserContext,
  type Locator,
  type Page
} from '@playwright/test';
import { BasePage } from './BasePage';

type SortOption = 'Default' | 'Price' | 'Name';
const SORT_VALUES: Readonly<Record<SortOption, string>> = {
  Default: '',
  Price: 'price',
  Name: 'name'
};

/** Search results and category listings, which share one layout. */
export class SearchPage extends BasePage {
  protected readonly URL = '/search';
  protected readonly TITLE = 'Search';

  private readonly heading: Locator;
  private readonly sortByDropdown: Locator;
  private readonly sortDirectionLink: Locator;
  private readonly searchResultItems: Locator;
  private readonly productNames: Locator;
  private readonly productCount: Locator;
  private readonly productPaginationButtons: Locator;
  private readonly breadCrumbs: Locator;
  private readonly noResults: Locator;

  constructor(page: Page, context: BrowserContext) {
    super(page, context);
    this.heading = page.getByRole('heading', { level: 1 });
    this.sortByDropdown = page.getByLabel('Sort by');
    this.sortDirectionLink = page.getByRole('link', {
      name: /^Sort (ascending|descending)$/
    });
    this.searchResultItems = page
      .getByRole('list', { name: 'Products' })
      .getByRole('listitem');
    this.productNames = this.searchResultItems.locator('.product-name');
    this.productCount = page.locator('.product-count');
    this.productPaginationButtons = page
      .getByRole('form', { name: 'Pages' })
      .getByRole('button');
    this.breadCrumbs = page.getByRole('navigation', { name: 'Breadcrumb' });
    this.noResults = page.getByText('No products found.');
  }

  async navigateToSearchPage(query = ''): Promise<void> {
    await this.open(
      `${this.URL}?${new URLSearchParams({ q: query }).toString()}`
    );
  }

  /** The title is 'Search: <query> | Demo Shop'. */
  override async assertTitle(query?: string): Promise<void> {
    await expect(this.page).toHaveTitle(
      query === undefined
        ? /^Search: .* \| Demo Shop$/
        : `Search: ${query} | Demo Shop`
    );
  }

  async assertHeadingValue(value: string): Promise<void> {
    await expect(this.heading).toHaveText(value);
  }

  /** Picks a sort order. The page reloads with the new order. */
  async sortItems(option: SortOption): Promise<void> {
    await this.sortByDropdown.selectOption({ label: option });
    await expect(this.page).toHaveURL(
      new RegExp(`[?&]sort=${SORT_VALUES[option]}(&|$)`)
    );
  }

  async clickOnSortDirectionArrowIcon(): Promise<void> {
    const before = this.page.url();
    await this.click(this.sortDirectionLink);
    await expect(this.page).not.toHaveURL(before);
  }

  async clickOnSearchResultItemByIndex(index: number): Promise<void> {
    await this.click(this.productNames, index);
  }

  async clickOnSearchResultItemByName(name: string): Promise<void> {
    await this.click(this.productNames.filter({ hasText: name }));
  }

  async getProductCount(): Promise<string> {
    return (await this.productCount.textContent()) ?? '';
  }

  async assertProductCount(expectedCount: number): Promise<void> {
    const noun = expectedCount === 1 ? 'product' : 'products';
    await expect(this.productCount).toHaveText(`${expectedCount} ${noun}`);
  }

  /** Checks the names on the current page of results, in order. */
  async assertProductNames(names: readonly string[]): Promise<void> {
    await expect(this.productNames).toHaveText([...names]);
  }

  async assertNoResults(): Promise<void> {
    await expect(this.noResults).toBeVisible();
    await expect(this.searchResultItems).toHaveCount(0);
  }

  async clickOnProductPaginationButtonByValue(value: number): Promise<void> {
    await this.click(
      this.productPaginationButtons.filter({ hasText: String(value) })
    );
    await expect(this.page).toHaveURL(new RegExp(`[?&]page=${value}(&|$)`));
  }

  async clickOnProductPaginationButtonByIndex(index: number): Promise<void> {
    await this.click(this.productPaginationButtons, index);
    await expect(this.page).toHaveURL(new RegExp(`[?&]page=${index + 1}(&|$)`));
  }

  async assertCurrentPage(value: number): Promise<void> {
    await expect(
      this.productPaginationButtons.and(
        this.page.locator('[aria-current="page"]')
      )
    ).toHaveText(String(value));
  }

  async assertBreadCrumbsHasText(expectedText: string): Promise<void> {
    await expect(this.breadCrumbs).toContainText(expectedText);
  }
}
