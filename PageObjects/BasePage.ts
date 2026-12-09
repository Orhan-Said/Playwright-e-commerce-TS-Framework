import { expect, type BrowserContext, type Page } from '@playwright/test';
import { WebActionsHelper } from '@helpers/WebActionsHelper';
import { Footer } from './SharedModules/Footer';
import { Header } from './SharedModules/Header';

const escapeRegExp = (text: string): string =>
  text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** A shop page: it has a path, a title, a header and a footer. */
export abstract class BasePage extends WebActionsHelper {
  readonly inHeader: Header;
  readonly inFooter: Footer;

  /** Path of the page, such as '/cart'. */
  protected abstract readonly URL: string;
  /** Title without the ' | Demo Shop' suffix. */
  protected abstract readonly TITLE: string;

  constructor(page: Page, context: BrowserContext) {
    super(page, context);
    this.inHeader = new Header(page, context);
    this.inFooter = new Footer(page, context);
  }

  async assertUrl(): Promise<void> {
    await expect(this.page).toHaveURL(
      new RegExp(`${escapeRegExp(this.URL)}(\\?.*)?$`)
    );
  }

  async assertTitle(): Promise<void> {
    await expect(this.page).toHaveTitle(`${this.TITLE} | Demo Shop`);
  }

  /** A success message shown after a form post. */
  async assertStatusMessage(text: string | RegExp): Promise<void> {
    await expect(this.page.getByRole('status')).toHaveText(text);
  }

  /** An error message shown after a form post. */
  async assertErrorMessage(text: string | RegExp): Promise<void> {
    await expect(this.page.getByRole('alert')).toContainText(text);
  }

  protected async open(path: string = this.URL): Promise<void> {
    await this.page.goto(path);
  }
}
