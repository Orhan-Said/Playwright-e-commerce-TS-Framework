import { expect, test, type Locator } from '@playwright/test';
import { WebActionsHelper } from '@helpers/WebActionsHelper';

// Exposes the protected helpers so the test can call them.
class Probe extends WebActionsHelper {
  clickAt(element: Locator, nth?: number) {
    return this.click(element, nth);
  }
  type(element: Locator, value: string, pressEnter = false) {
    return this.enterValue(element, value, { pressEnter });
  }
}

const BUTTONS = `
  <p id="out">none</p>
  <button onclick="out.textContent='first'">Go</button>
  <button onclick="out.textContent='second'">Go</button>
  <button onclick="out.textContent='third'">Go</button>
  <form onsubmit="event.preventDefault(); out.textContent='submitted ' + q.value">
    <input id="q" aria-label="Query" value="old">
  </form>`;

test.describe('WebActionsHelper', () => {
  test.beforeEach(async ({ page }) => {
    await page.setContent(BUTTONS);
  });

  test('click with nth 0 clicks the first match', async ({ page, context }) => {
    await new Probe(page, context).clickAt(page.getByRole('button'), 0);
    await expect(page.locator('#out')).toHaveText('first');
  });

  test('click with the last index clicks the last match', async ({
    page,
    context
  }) => {
    await new Probe(page, context).clickAt(page.getByRole('button'), 2);
    await expect(page.locator('#out')).toHaveText('third');
  });

  test('click past the last match throws and clicks nothing', async ({
    page,
    context
  }) => {
    const probe = new Probe(page, context);
    await expect(probe.clickAt(page.getByRole('button'), 3)).rejects.toThrow(
      'there are 3 matches'
    );
    await expect(probe.clickAt(page.getByRole('button'), -1)).rejects.toThrow(
      RangeError
    );
    await expect(page.locator('#out')).toHaveText('none');
  });

  test('enterValue replaces the value and can press Enter', async ({
    page,
    context
  }) => {
    await new Probe(page, context).type(page.getByLabel('Query'), 'shoes', true);
    await expect(page.locator('#out')).toHaveText('submitted shoes');
  });
});
