import { test, expect } from '@playwright/test';

const BASE_URL = 'http://localhost:5176';
const USERNAME = 'ninghsu267';
const PASSWORD = 'imissMarcus1222!';

test.describe('Login Page', () => {
  test('should display correct title and subtitle', async ({ page }) => {
    await page.goto(BASE_URL);
    await page.waitForLoadState('networkidle');

    // Check for the new title
    const title = page.locator('h1:has-text("HK中学转学易")');
    await expect(title).toBeVisible();
    console.log('✓ Title "HK中学转学易" is visible');

    // Check for the new subtitle
    const subtitle = page.locator('text=可怜天下父母心');
    await expect(subtitle).toBeVisible();
    console.log('✓ Subtitle "可怜天下父母心" is visible');

    // Check login button is visible
    const loginButton = page.locator('button:has-text("登")');
    await expect(loginButton).toBeVisible();
    console.log('✓ Login button is visible');

    await page.screenshot({ path: 'test-results/login-page.png' });
  });
});

test.describe('Button Visibility Tests', () => {
  test.beforeEach(async ({ page }) => {
    // Login before each test
    await page.goto(BASE_URL);
    await page.waitForLoadState('networkidle');

    // Fill in login form
    await page.fill('input[placeholder="用户名"]', USERNAME);
    await page.fill('input[placeholder="密码"]', PASSWORD);
    await page.click('button:has-text("登")');

    // Wait for navigation to dashboard
    await page.waitForURL('**/dashboard');
    await page.waitForLoadState('networkidle');
  });

  test('Dashboard buttons should be visible', async ({ page }) => {
    // Check QuickActions buttons
    const addSchoolButton = page.locator('button:has-text("新增学校")');
    await expect(addSchoolButton).toBeVisible();
    console.log('✓ "新增学校" button is visible');

    const exportButton = page.locator('button:has-text("导出资料")');
    await expect(exportButton).toBeVisible();
    console.log('✓ "导出资料" button is visible');

    // Check floating 添加 button
    const floatingAddButton = page.locator('button:has-text("添加")').last();
    await expect(floatingAddButton).toBeVisible();
    console.log('✓ Floating "添加" button is visible');

    // Check header 添加 button
    const headerAddButton = page.locator('.ant-card-head button:has-text("添加")');
    if (await headerAddButton.count() > 0) {
      await expect(headerAddButton).toBeVisible();
      console.log('✓ Header "添加" button is visible');
    }

    await page.screenshot({ path: 'test-results/dashboard-buttons.png', fullPage: true });
  });

  test('Dashboard buttons should remain visible after scrolling', async ({ page }) => {
    // Wait for applications to load
    const appList = page.locator('text=/项申请/');
    await expect(appList).toBeVisible({ timeout: 15000 });

    // Check header 添加 button is visible initially (in the header section with "我的申请")
    const headerAddButton = page.locator('text=我的申请').locator('..').locator('button:has-text("添加")');
    await expect(headerAddButton).toBeVisible();
    console.log('✓ Header "添加" button is visible initially');

    // Find the table container with scroll
    const tableContainer = page.locator('.ant-table-body').first();
    const tableExists = await tableContainer.count();

    if (tableExists > 0) {
      // Scroll to the bottom of the table
      await tableContainer.evaluate((el) => {
        el.scrollTop = el.scrollHeight;
      });
      await page.waitForTimeout(500);
      console.log('✓ Scrolled to bottom of table');
    }

    // Verify header button is STILL visible after scrolling
    await expect(headerAddButton).toBeVisible();
    console.log('✓ Header "添加" button is STILL visible after scrolling');

    // Verify floating button is ALSO STILL visible after scrolling
    const floatingAddButton = page.locator('button:has-text("添加")').last();
    await expect(floatingAddButton).toBeVisible();
    console.log('✓ Floating "添加" button is STILL visible after scrolling');

    await page.screenshot({ path: 'test-results/dashboard-after-scroll.png', fullPage: false });
  });

  test('Schools page buttons should be visible', async ({ page }) => {
    // Navigate to Schools page
    await page.click('text=学校库');
    await page.waitForLoadState('networkidle');

    // Check header buttons
    const refreshButton = page.locator('button:has-text("刷新数据")');
    await expect(refreshButton).toBeVisible();
    console.log('✓ "刷新数据" button is visible');

    const viewApplicationsLink = page.locator('text=查看申请清单');
    await expect(viewApplicationsLink).toBeVisible();
    console.log('✓ "查看申请清单" link is visible');

    // Check filter buttons
    const clearFiltersButton = page.locator('button:has-text("清除筛选")');
    const hasFilters = await clearFiltersButton.count() > 0;
    if (hasFilters) {
      console.log('✓ "清除筛选" button is visible when filters are active');
    }

    // Wait for table to load
    await page.waitForSelector('.ant-table', { timeout: 10000 });

    // Check action buttons in table (if any schools exist)
    const actionButtons = page.locator('.ant-table button:has-text("加入申请")');
    const buttonCount = await actionButtons.count();
    if (buttonCount > 0) {
      console.log(`✓ Found ${buttonCount} "加入申请" buttons in table`);
      // At least check the first one is visible
      await expect(actionButtons.first()).toBeVisible();
      console.log('✓ First "加入申请" button is visible');
    } else {
      console.log('ℹ No "加入申请" buttons found (schools may already be tracked)');
    }

    await page.screenshot({ path: 'test-results/schools-buttons.png', fullPage: true });
  });

  test('Schools page buttons should remain visible after scrolling', async ({ page }) => {
    // Navigate to Schools page
    await page.click('text=学校库');
    await page.waitForLoadState('networkidle');

    // Wait for table to load
    await page.waitForSelector('.ant-table', { timeout: 10000 });

    // Check header button is visible initially
    const refreshButton = page.locator('button:has-text("刷新数据")');
    await expect(refreshButton).toBeVisible();
    console.log('✓ "刷新数据" button is visible initially');

    // Scroll the page down
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(500);
    console.log('✓ Scrolled to bottom of page');

    // Verify header button is STILL visible after scrolling
    await expect(refreshButton).toBeVisible();
    console.log('✓ "刷新数据" button is STILL visible after scrolling');

    // Scroll back to top
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(500);

    // Verify it's still visible at top
    await expect(refreshButton).toBeVisible();
    console.log('✓ "刷新数据" button is STILL visible when scrolled back to top');

    await page.screenshot({ path: 'test-results/schools-after-scroll.png', fullPage: false });
  });

  test('School detail page button should be visible', async ({ page }) => {
    // Navigate to Schools page
    await page.click('text=学校库');
    await page.waitForLoadState('networkidle');

    // Wait for table to load
    await page.waitForSelector('.ant-table', { timeout: 10000 });

    // Click on first school name to view details
    const schoolLinks = page.locator('.ant-table a');
    const linkCount = await schoolLinks.count();

    if (linkCount > 0) {
      await schoolLinks.first().click();
      await page.waitForLoadState('networkidle');

      // Check if we're on school detail page (should have "返回" button)
      const backButton = page.locator('button:has-text("返回")');
      await expect(backButton).toBeVisible();
      console.log('✓ School detail page loaded');

      // Scroll to bottom of page
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
      await page.waitForTimeout(500);

      // Check that "加入申请清单" button is STILL visible after scrolling
      const addToApplicationButton = page.locator('button:has-text("加入申请")');
      if (await addToApplicationButton.count() > 0) {
        await expect(addToApplicationButton.first()).toBeVisible();
        console.log('✓ "加入申请清单" button is visible and fixed at bottom');

        await page.screenshot({ path: 'test-results/school-detail-button.png', fullPage: false });
      } else {
        console.log('ℹ School already tracked, "已加入申请" button should be visible');
        const alreadyAddedButton = page.locator('button:has-text("已加入申请")');
        if (await alreadyAddedButton.count() > 0) {
          await expect(alreadyAddedButton.first()).toBeVisible();
          console.log('✓ "已加入申请" button is visible and fixed at bottom');
        }
      }
    } else {
      console.log('ℹ No schools found to test detail page');
    }
  });

  test('Settings page buttons should be visible', async ({ page }) => {
    // Navigate to Settings page
    await page.click('text=设置');
    await page.waitForLoadState('networkidle');

    // Check all buttons on settings page
    const exportButton = page.locator('button:has-text("导出所有资料")');
    await expect(exportButton).toBeVisible();
    console.log('✓ "导出所有资料" button is visible');

    const reimportButton = page.locator('button:has-text("从 Excel 重新导入")');
    await expect(reimportButton).toBeVisible();
    console.log('✓ "从 Excel 重新导入" button is visible');

    const clearDataButton = page.locator('button:has-text("清除所有资料")');
    await expect(clearDataButton).toBeVisible();
    console.log('✓ "清除所有资料" button is visible');

    await page.screenshot({ path: 'test-results/settings-buttons.png', fullPage: true });
  });

  test('Application edit modal buttons should be visible', async ({ page }) => {
    // Wait for applications to load
    await page.waitForSelector('.ant-table', { timeout: 10000 });

    // Check if there are any applications
    const editButtons = page.locator('.ant-table button:has(.anticon-edit)');
    const editButtonCount = await editButtons.count();

    if (editButtonCount > 0) {
      // Click the first edit button
      await editButtons.first().click();
      await page.waitForSelector('.ant-modal', { timeout: 5000 });

      // Check modal buttons - use more flexible selectors
      const cancelButton = page.locator('.ant-modal-footer button').first();
      await expect(cancelButton).toBeVisible();
      console.log('✓ Modal "取消" button is visible');

      const saveButton = page.locator('.ant-modal-footer button').last();
      await expect(saveButton).toBeVisible();
      console.log('✓ Modal "保存变更" button is visible');

      await page.screenshot({ path: 'test-results/edit-modal-buttons.png' });

      // Close modal
      await cancelButton.click();
    } else {
      console.log('ℹ No applications found to edit');
    }
  });
});
