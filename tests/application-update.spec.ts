import { test, expect } from '@playwright/test';

const BASE_URL = process.env.BASE_URL || 'http://localhost:5173';
const TEST_EMAIL = 'ninghsu267@qq.com';
const TEST_PASSWORD = 'imissMarcus1222!';

async function login(page: import('@playwright/test').Page) {
  await page.goto(`${BASE_URL}/login`);
  await page.waitForSelector('input[placeholder="邮箱"]', { timeout: 15000 });
  await page.locator('input[placeholder="邮箱"]').fill(TEST_EMAIL);
  await page.locator('input[placeholder="密码"]').fill(TEST_PASSWORD);
  await page.click('button:has-text("登")');
  await page.waitForURL('**/dashboard', { timeout: 15000 });
}

test.describe('Application Update Feature', () => {
  test.beforeEach(async ({ page }) => {
    await login(page);
  });

  test('should update application status successfully', async ({ page }) => {
    await page.goto(`${BASE_URL}/dashboard`);

    // Wait for applications table to load
    await page.waitForSelector('.ant-table-row', { timeout: 15000 });

    // Get first row data
    const firstRow = page.locator('.ant-table-row').first();
    const schoolName = await firstRow.locator('button.text-teal-600').textContent();
    const currentStatus = await firstRow.locator('.ant-tag').first().textContent();
    console.log(`School: ${schoolName}, Current status: ${currentStatus}`);

    // Click edit button
    await firstRow.locator('button:has(.anticon-edit)').click();

    // Wait for modal
    const modal = page.locator('.ant-modal:visible');
    await expect(modal).toBeVisible({ timeout: 5000 });

    // Intercept the PUT request
    const putPromise = page.waitForResponse(
      (resp) => resp.url().includes('/api/applications/') && resp.request().method() === 'PUT',
      { timeout: 10000 }
    );

    // Select a different status
    const statuses = ['待提交', '已提交', '待考试', '已考试', '面试中', '已录取', '已拒绝', '已退出'];
    const newStatus = statuses.find((s) => s !== currentStatus) || '已提交';

    await modal.locator('.ant-select').first().click();
    await page.locator('.ant-select-dropdown:visible .ant-select-item', { hasText: newStatus }).click();

    // Click save
    await modal.locator('button:has-text("保存变更")').click();

    // Verify PUT request succeeded
    const putResponse = await putPromise;
    expect(putResponse.status()).toBe(200);

    const putBody = await putResponse.json();
    expect(putBody.status).toBe(newStatus);
    console.log(`✅ PUT request succeeded with status: ${putBody.status}`);

    // Wait for modal to close and table to refresh
    await expect(modal).not.toBeVisible({ timeout: 5000 });
    await page.waitForTimeout(1000);

    // Verify the status updated in the UI
    const updatedRow = page.locator('.ant-table-row', { hasText: schoolName! }).first();
    const updatedStatus = await updatedRow.locator('.ant-tag').first().textContent();
    expect(updatedStatus).toBe(newStatus);
    console.log(`✅ UI reflects new status: ${updatedStatus}`);
  });

  test('should update application notes, method, and grades', async ({ page }) => {
    await page.goto(`${BASE_URL}/dashboard`);
    await page.waitForSelector('.ant-table-row', { timeout: 15000 });

    const firstRow = page.locator('.ant-table-row').first();
    const schoolName = await firstRow.locator('button.text-teal-600').textContent();

    // Open edit modal
    await firstRow.locator('button:has(.anticon-edit)').click();
    const modal = page.locator('.ant-modal:visible');
    await expect(modal).toBeVisible({ timeout: 5000 });

    // Intercept PUT request
    const putPromise = page.waitForResponse(
      (resp) => resp.url().includes('/api/applications/') && resp.request().method() === 'PUT',
      { timeout: 10000 }
    );

    // Fill in fields
    const testNotes = `Playwright test note ${Date.now()}`;
    const testMethod = '网上申请';
    const testGrades = 'F1, F3';

    await modal.locator('textarea[placeholder="添加备注..."]').fill(testNotes);
    await modal.locator('input[placeholder="例如：可线上、需到校"]').fill(testMethod);
    await modal.locator('input[placeholder="例如：F1, F2, F3"]').fill(testGrades);

    // Set date to today
    await modal.locator('input[placeholder="选择日期"]').click();
    await page.waitForTimeout(500);
    // Click a visible date cell (today or any available date)
    const dateCell = page.locator('.ant-picker-dropdown:visible .ant-picker-cell-selected .ant-picker-cell-inner, .ant-picker-dropdown:visible .ant-picker-cell-today .ant-picker-cell-inner').first();
    if (await dateCell.count() > 0) {
      await dateCell.click();
    } else {
      // Fallback: click first available date
      await page.locator('.ant-picker-dropdown:visible .ant-picker-cell-inner').nth(5).click();
    }

    // Save
    await modal.locator('button:has-text("保存变更")').click();

    // Verify PUT succeeded
    const putResponse = await putPromise;
    expect(putResponse.status()).toBe(200);
    const putBody = await putResponse.json();
    expect(putBody.notes).toBe(testNotes);
    expect(putBody.applicationMethod).toBe(testMethod);
    expect(putBody.openGrades).toBe(testGrades);
    console.log('✅ PUT request succeeded with all field updates');

    // Verify UI updated
    await expect(modal).not.toBeVisible({ timeout: 5000 });
    await page.waitForTimeout(1000);

    // Re-open modal to verify persistence
    await page.locator('.ant-table-row').first().locator('button:has(.anticon-edit)').click();
    const verifyModal = page.locator('.ant-modal:visible');
    await expect(verifyModal).toBeVisible({ timeout: 5000 });

    const savedNotes = await verifyModal.locator('textarea[placeholder="添加备注..."]').inputValue();
    const savedMethod = await verifyModal.locator('input[placeholder="例如：可线上、需到校"]').inputValue();
    const savedGrades = await verifyModal.locator('input[placeholder="例如：F1, F2, F3"]').inputValue();

    expect(savedNotes).toBe(testNotes);
    expect(savedMethod).toBe(testMethod);
    expect(savedGrades).toBe(testGrades);
    console.log('✅ All fields persisted correctly');
  });

  test('should handle network errors gracefully', async ({ page }) => {
    await page.goto(`${BASE_URL}/dashboard`);
    await page.waitForSelector('.ant-table-row', { timeout: 15000 });

    // Abort all PUT requests to simulate network failure
    await page.route('**/api/applications/*', (route) => {
      if (route.request().method() === 'PUT') {
        route.abort('failed');
      } else {
        route.continue();
      }
    });

    const firstRow = page.locator('.ant-table-row').first();
    await firstRow.locator('button:has(.anticon-edit)').click();

    const modal = page.locator('.ant-modal:visible');
    await expect(modal).toBeVisible({ timeout: 5000 });

    // Try to save - should not crash
    await modal.locator('.ant-select').first().click();
    await page.locator('.ant-select-dropdown:visible .ant-select-item').nth(1).click();
    await modal.locator('button:has-text("保存变更")').click();

    // Modal should still close (current behavior)
    await expect(modal).not.toBeVisible({ timeout: 5000 });
    console.log('✅ Application handles network errors without crashing');
  });
});
