import {
  expect,
  type BrowserContext,
  type Locator,
  type Page
} from '@playwright/test';
import { BasePage } from './BasePage';

export class ProductPage extends BasePage {
  protected readonly URL = '/product/';
  protected readonly TITLE = '';

  private readonly heading: Locator;
  private readonly price: Locator;
  private readonly stockStatus: Locator;
  private readonly quantityInput: Locator;
  private readonly addToCartButton: Locator;

  constructor(page: Page, context: BrowserContext) {
    super(page, context);
    this.heading = page.getByRole('heading', { level: 1 });
    this.price = page.getByTestId('product-price');
    this.stockStatus = page.getByTestId('stock-status');
    this.quantityInput = page.getByLabel('Quantity');
    this.addToCartButton = page.getByRole('button', { name: 'Add to cart' });
  }

  async navigateToProductPage(slug: string): Promise<void> {
    await this.open(`${this.URL}${slug}`);
  }

  override async assertTitle(): Promise<void> {
    await expect(this.page).toHaveTitle(
      `${await this.heading.innerText()} | Demo Shop`
    );
  }

  async assertProduct(name: string, price: string): Promise<void> {
    await expect(this.heading).toHaveText(name);
    await expect(this.price).toHaveText(price);
  }

  async assertStockStatus(text: string): Promise<void> {
    await expect(this.stockStatus).toHaveText(text);
  }

  async addToCart(quantity = 1): Promise<void> {
    await this.enterValue(this.quantityInput, String(quantity));
    await this.click(this.addToCartButton);
  }

  async assertAddedToCart(name: string, quantity = 1): Promise<void> {
    await this.assertStatusMessage(
      `Added to cart: ${name} (quantity ${quantity})`
    );
  }

  async assertAddToCartDisabled(): Promise<void> {
    await expect(this.addToCartButton).toBeDisabled();
  }
}
