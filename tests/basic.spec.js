const { test, expect } = require('@playwright/test');

test('should show choices after clicking start', async ({ page }) => {
  await page.goto('/');
  // Find the start button within the pixurl-utility shadow DOM
  const startBtn = page.locator('pixurl-utility').locator('div#start-btn');
  await startBtn.click();
  
  const importBtn = page.locator('pixurl-utility').locator('button#choose-import');
  await expect(importBtn).toBeVisible();
});
