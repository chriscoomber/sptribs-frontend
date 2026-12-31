import { Page, expect, test } from '@playwright/test';

const answer = (page: Page, name: 'analytics' | 'apm', value: 'on' | 'off') =>
  page.locator(`input[name="${name}"][value="${value}"]`);

for (const javaScriptEnabled of [true, false]) {
  test.describe(javaScriptEnabled ? 'with JavaScript' : 'without JavaScript', () => {
    test.use({ javaScriptEnabled });

    test('saves cookie preferences and lets them be changed', async ({ page }) => {
      const savedMessage = page.locator('.cookie-preference-success');

      for (const [analytics, apm] of [
        ['on', 'off'],
        ['off', 'on'],
      ] as const) {
        await page.goto('/cookies');
        await expect(savedMessage).toBeHidden();
        await answer(page, 'analytics', analytics).check();
        await answer(page, 'apm', apm).check();
        await page.locator('.cookie-preferences-form button').click();
        await expect(savedMessage).toBeVisible();
        const alert = savedMessage.getByRole('alert');
        await expect(alert).toHaveAccessibleName(await savedMessage.locator('h2').innerText());
        if (javaScriptEnabled) {
          // The page doesn't reload, so focus has to move from the button to the message.
          await expect(alert).toBeFocused();
        }

        await page.goto('/cookies');
        await expect(answer(page, 'analytics', analytics)).toBeChecked();
        await expect(answer(page, 'apm', apm)).toBeChecked();
      }
    });
  });
}

test('analytics cookies accepted in the banner can be turned off on the cookies page', async ({ page }) => {
  await page.goto('/privacy-policy');
  await page.locator('.cookie-banner-accept-button').click();
  await page.goto('/cookies');
  await expect(answer(page, 'analytics', 'on')).toBeChecked();

  await answer(page, 'analytics', 'off').check();
  await page.locator('.cookie-preferences-form button').click();
  await page.goto('/cookies');
  await expect(answer(page, 'analytics', 'off')).toBeChecked();
});
