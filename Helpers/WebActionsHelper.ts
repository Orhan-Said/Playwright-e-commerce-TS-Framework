// Base class for page objects: shared browser actions with clear failures.
import { readFile } from 'node:fs/promises';
import type { BrowserContext, Locator, Page } from '@playwright/test';

export interface EnterValueOptions {
  /** Press Enter after the value is in. Default false. */
  readonly pressEnter?: boolean;
  /** Type one key at a time with this delay. Default 0, which fills the field at once. */
  readonly delayMs?: number;
}

export class WebActionsHelper {
  constructor(
    protected readonly page: Page,
    protected readonly context: BrowserContext
  ) {}

  /** Reads a text file, for example a fixture with values to type. */
  async readValuesFromTextFile(filePath: string): Promise<string> {
    return readFile(filePath, 'utf-8');
  }

  async goBack(): Promise<void> {
    await this.page.goBack();
  }

  /**
   * Clicks the element, or its nth match (0 is the first). Playwright waits for the
   * element to be visible, stable and enabled. An nth past the last match throws
   * instead of clicking something else.
   */
  protected async click(element: Locator, nth?: number): Promise<void> {
    const target =
      nth === undefined ? element : await this.nthMatch(element, nth);
    await target.click();
  }

  /** Clears the field and enters the value. */
  protected async enterValue(
    element: Locator,
    value: string,
    options: EnterValueOptions = {}
  ): Promise<void> {
    const { pressEnter = false, delayMs = 0 } = options;
    if (delayMs > 0) {
      await element.clear();
      await element.pressSequentially(value, { delay: delayMs });
    } else {
      await element.fill(value);
    }
    if (pressEnter) await element.press('Enter');
  }

  private async nthMatch(element: Locator, nth: number): Promise<Locator> {
    if (!Number.isInteger(nth) || nth < 0) {
      throw new RangeError(`nth must be a whole number from 0. Got ${nth}.`);
    }
    await element.first().waitFor();
    const count = await element.count();
    if (nth >= count) {
      throw new RangeError(
        `Cannot use match ${nth} of ${element.toString()}: there are ${count} matches.`
      );
    }
    return element.nth(nth);
  }
}
