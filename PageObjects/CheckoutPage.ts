import {
  expect,
  type BrowserContext,
  type Locator,
  type Page
} from '@playwright/test';
import type { ShippingDetails } from '@datatypes/CustomDataTypes';
import { BasePage } from './BasePage';

/** Checkout step 1: contact, shipping address and shipping method. */
export class CheckoutPage extends BasePage {
  protected readonly URL = '/checkout';
  protected readonly TITLE = 'Checkout';

  private readonly email: Locator;
  private readonly firstName: Locator;
  private readonly lastName: Locator;
  private readonly addressLine1: Locator;
  private readonly addressLine2: Locator;
  private readonly city: Locator;
  private readonly state: Locator;
  private readonly zip: Locator;
  private readonly country: Locator;
  private readonly continueButton: Locator;
  private readonly errorSummary: Locator;

  constructor(page: Page, context: BrowserContext) {
    super(page, context);
    this.email = page.getByLabel('Email', { exact: true });
    this.firstName = page.getByLabel('First name');
    this.lastName = page.getByLabel('Last name');
    this.addressLine1 = page.getByLabel('Address', { exact: true });
    this.addressLine2 = page.getByLabel('Apartment, suite (optional)');
    this.city = page.getByLabel('City');
    this.state = page.getByLabel('State or region');
    this.zip = page.getByLabel('ZIP or postal code');
    this.country = page.getByLabel('Country');
    this.continueButton = page.getByRole('button', {
      name: 'Continue to payment'
    });
    this.errorSummary = page.getByRole('alert');
  }

  async navigateToCheckoutPage(): Promise<void> {
    await this.open();
  }

  async fillShippingDetails(details: ShippingDetails): Promise<void> {
    await this.enterValue(this.email, details.email);
    await this.enterValue(this.firstName, details.firstName);
    await this.enterValue(this.lastName, details.lastName);
    await this.enterValue(this.addressLine1, details.address.addressLine1);
    await this.enterValue(this.addressLine2, details.address.addressLine2);
    await this.enterValue(this.city, details.address.city);
    await this.enterValue(this.state, details.address.state);
    await this.enterValue(this.zip, details.address.zipCode);
    await this.country.selectOption(details.address.country);
    await this.chooseShippingMethod(details.shippingMethod);
  }

  async chooseShippingMethod(
    method: ShippingDetails['shippingMethod']
  ): Promise<void> {
    const label = method === 'express' ? /^Express/ : /^Standard/;
    await this.page.getByRole('radio', { name: label }).check();
  }

  async assertShippingPrice(
    method: ShippingDetails['shippingMethod'],
    price: string
  ) {
    const label =
      method === 'express' ? 'Express (next day)' : 'Standard (3 to 5 days)';
    await expect(
      this.page.getByRole('radio', { name: `${label}, ${price}` })
    ).toBeVisible();
  }

  async continueToPayment(): Promise<void> {
    await this.click(this.continueButton);
  }

  /** Checks the form shows the signed-in shopper's saved details. */
  async assertPrefilled(
    details: Omit<ShippingDetails, 'shippingMethod'>
  ): Promise<void> {
    await expect(this.email).toHaveValue(details.email);
    await expect(this.firstName).toHaveValue(details.firstName);
    await expect(this.lastName).toHaveValue(details.lastName);
    await expect(this.addressLine1).toHaveValue(details.address.addressLine1);
    await expect(this.city).toHaveValue(details.address.city);
    await expect(this.state).toHaveValue(details.address.state);
    await expect(this.zip).toHaveValue(details.address.zipCode);
    await expect(this.country).toHaveValue(details.address.country);
  }

  async assertErrors(messages: readonly string[]): Promise<void> {
    await expect(this.errorSummary).toContainText('There is a problem');
    await expect(this.errorSummary.getByRole('listitem')).toHaveText([
      ...messages
    ]);
  }
}
