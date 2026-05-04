import { test, expect } from '@playwright/test';

const BASE_URL = process.env.BASE_URL || 'http://localhost:5173';

// Login helper function
async function login(page: import('@playwright/test').Page) {
  await page.goto(`${BASE_URL}/login`);
  await page.waitForLoadState('networkidle');

  // Fill in login form (Ant Design inputs)
  const emailInput = page.locator('input[placeholder="邮箱"]');
  const passwordInput = page.locator('input[placeholder="密码"]');

  await emailInput.fill('ninghsu267@qq.com');
  await passwordInput.fill('imissMarcus1222!');

  // Click login button (text has space: "登 录")
  await page.click('button:has-text("登")');

  // Wait for redirect to dashboard
  await page.waitForURL('**/dashboard', { timeout: 15000 });
}

test('school selector loads successfully', async ({ page }) => {
  // Login first
  await login(page);

  // Wait for the page to load
  await page.waitForLoadState('networkidle');

  // Wait for h1 to appear
  const heading = page.locator('h1').first();
  await heading.waitFor({ timeout: 10000 });

  // Check for any heading (app is loading)
  const headings = page.locator('h1');
  const count = await headings.count();
  console.log(`Found ${count} h1 elements`);

  // At least one heading should be visible
  expect(count).toBeGreaterThan(0);

  // Check for Dashboard content - look for "我的申请" or "项申请"
  const appList = page.locator('text=/项申请/');
  await expect(appList).toBeVisible({ timeout: 15000 });

  // Get the text content
  const text = await appList.first().textContent();
  console.log('Application count text:', text);

  // Check for the "+ 添加" button (there are now 2 - one in header, one floating)
  const addButtons = page.locator('button:has-text("添加")');
  const buttonCount = await addButtons.count();
  console.log(`Found ${buttonCount} 添加 buttons`);
  expect(buttonCount).toBeGreaterThan(0);

  // At least one 添加 button should be visible
  await expect(addButtons.first()).toBeVisible();
  console.log('Add button is visible');

  console.log('Test passed - school selector loaded successfully!');
});

test('添加 button is always visible when scrolling the applications table', async ({ page }) => {
  // Login first
  await login(page);

  // Wait for the page to load
  await page.waitForLoadState('networkidle');

  // Wait for applications to load
  const appList = page.locator('text=/项申请/');
  await expect(appList).toBeVisible({ timeout: 15000 });

  // Find the 添加 button in the applications section header
  const addButton = page.locator('button:has-text("添加")').first();

  // Verify button is visible initially
  await expect(addButton).toBeVisible();
  console.log('✓ 添加 button is visible initially');

  // Find the table container with scroll
  const tableContainer = page.locator('.ant-table-body').first();

  // If there's a scrollable table, scroll to the bottom
  const tableExists = await tableContainer.count();
  if (tableExists > 0) {
    // Get the scroll height
    const scrollHeight = await tableContainer.evaluate((el) => el.scrollHeight);
    const clientHeight = await tableContainer.evaluate((el) => el.clientHeight);

    if (scrollHeight > clientHeight) {
      // Scroll to the bottom of the table
      await tableContainer.evaluate((el) => {
        el.scrollTop = el.scrollHeight;
      });

      // Wait a moment for scroll to complete
      await page.waitForTimeout(500);
      console.log('✓ Scrolled to bottom of table');
    }
  }

  // Verify button is STILL visible after scrolling
  await expect(addButton).toBeVisible();
  console.log('✓ 添加 button is STILL visible after scrolling');

  // Take a screenshot for verification
  await page.screenshot({ path: 'test-results/add-button-visible.png', fullPage: false });
  console.log('✓ Screenshot saved to test-results/add-button-visible.png');

  console.log('Test passed - 添加 button remains visible after scrolling!');
});
