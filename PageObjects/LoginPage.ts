import { type BrowserContext, type Locator, type Page } from '@playwright/test';
import { BasePage } from './BasePage';

export class LoginPage extends BasePage {
  protected readonly URL = '/account/login';
  protected readonly TITLE = 'Sign in';

  private readonly email: Locator;
  private readonly password: Locator;
  private readonly signInButton: Locator;

  constructor(page: Page, context: BrowserContext) {
    super(page, context);
    this.email = page.getByLabel('Email');
    this.password = page.getByLabel('Password');
    this.signInButton = page
      .getByRole('main')
      .getByRole('button', { name: 'Sign in' });
  }

  async navigateToLoginPage(): Promise<void> {
    await this.open();
  }

  async login(email: string, password: string): Promise<void> {
    await this.enterValue(this.email, email);
    await this.enterValue(this.password, password);
    await this.click(this.signInButton);
  }
}
