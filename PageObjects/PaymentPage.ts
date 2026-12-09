import {
  expect,
  type BrowserContext,
  type Locator,
  type Page
} from '@playwright/test';
import type { CreditCardData } from '@datatypes/CustomDataTypes';
import { BasePage } from './BasePage';

/** Checkout step 2: card details and the order totals. */
export class PaymentPage extends BasePage {
  protected readonly URL = '/checkout/payment';
  protected readonly TITLE = 'Payment';

  private readonly nameOnCard: Locator;
  private readonly cardNumber: Locator;
  private readonly expiry: Locator;
  private readonly securityCode: Locator;
  private readonly payButton: Locator;
  private readonly subtotal: Locator;
  private readonly shipping: Locator;
  private readonly total: Locator;
  private readonly shipTo: Locator;

  constructor(page: Page, context: BrowserContext) {
    super(page, context);
    this.nameOnCard = page.getByLabel('Name on card');
    this.cardNumber = page.getByLabel('Card number');
    this.expiry = page.getByLabel('Expiry date (MM/YY)');
    this.securityCode = page.getByLabel('Security code');
    this.payButton = page.getByRole('button', { name: /^Pay \$/ });
    this.subtotal = page.getByTestId('subtotal');
    this.shipping = page.getByTestId('shipping');
    this.total = page.getByTestId('total');
    this.shipTo = page.getByTestId('ship-to');
  }

  async assertTotals(totals: {
    subtotal: string;
    shipping: string;
    total: string;
  }) {
    await expect(this.subtotal).toHaveText(totals.subtotal);
    await expect(this.shipping).toHaveText(totals.shipping);
    await expect(this.total).toHaveText(totals.total);
    await expect(this.payButton).toHaveText(`Pay ${totals.total}`);
  }

  async assertShipTo(text: string | RegExp): Promise<void> {
    await expect(this.shipTo).toContainText(text);
  }

  async enterCard(card: CreditCardData, nameOnCard: string): Promise<void> {
    await this.enterValue(this.nameOnCard, nameOnCard);
    await this.enterValue(this.cardNumber, card.cardNumber);
    await this.enterValue(
      this.expiry,
      `${card.expirationDate.month}/${card.expirationDate.year}`
    );
    await this.enterValue(this.securityCode, card.cvvNumber);
  }

  async payWith(card: CreditCardData, nameOnCard: string): Promise<void> {
    await this.enterCard(card, nameOnCard);
    await this.click(this.payButton);
  }

  /** Checks the payment was refused and the page stayed on the payment step. */
  async assertPaymentRefused(message: string): Promise<void> {
    await this.assertErrorMessage(message);
    await this.assertUrl();
  }
}
