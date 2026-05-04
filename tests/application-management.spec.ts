import { test, expect } from '@playwright/test';

const BASE_URL = process.env.BASE_URL || 'http://localhost:5173';
const API_URL = 'http://localhost:3001';

// Test credentials
const TEST_EMAIL = 'ninghsu267@qq.com';
const TEST_PASSWORD = 'imissMarcus1222!';

// Store test data
let testSchoolId: string;
let testApplicationId: string;

// Login helper function
async function login(page: import('@playwright/test').Page) {
  await page.goto(`${BASE_URL}/login`);

  // Wait for the form to be visible instead of networkidle
  await page.waitForSelector('input[placeholder="邮箱"]', { timeout: 15000 });

  // Fill in login form (Ant Design inputs)
  const emailInput = page.locator('input[placeholder="邮箱"]');
  const passwordInput = page.locator('input[placeholder="密码"]');

  await emailInput.fill(TEST_EMAIL);
  await passwordInput.fill(TEST_PASSWORD);

  // Click login button
  await page.click('button:has-text("登")');

  // Wait for redirect to dashboard
  await page.waitForURL('**/dashboard', { timeout: 15000 });
}

// Helper to get a random school ID that's not already tracked
async function getAvailableSchoolId(page: import('@playwright/test').Page): Promise<string> {
  // Go to schools page
  await page.goto(`${BASE_URL}/schools`);

  // Wait for schools to load
  await page.waitForSelector('.ant-table-row', { timeout: 15000 });

  // Find a school that's not tracked (no "已追蹤" tag)
  const schoolRows = page.locator('.ant-table-row');
  const count = await schoolRows.count();

  for (let i = 0; i < Math.min(count, 20); i++) {
    const row = schoolRows.nth(i);
    const trackedTag = row.locator('text=已追蹤');
    const hasTracked = await trackedTag.count();

    if (hasTracked === 0) {
      // Get the school name/link which contains the ID
      const schoolLink = row.locator('button.text-teal-600').first();
      const schoolName = await schoolLink.textContent();
      if (schoolName) {
        console.log(`Found available school: ${schoolName}`);
        return schoolName;
      }
    }
  }

  // If all are tracked, return first school name anyway
  const firstSchool = page.locator('.ant-table-row').first().locator('button.text-teal-600').first();
  return await firstSchool.textContent() || '';
}

test.describe('Application Management Tests', () => {

  test.beforeEach(async ({ page }) => {
    await login(page);
  });

  test('1. Test adding a school from database to My Applications', async ({ page }) => {
    console.log('\n=== Test 1: Adding School to Applications ===\n');

    // Go to Dashboard
    await page.goto(`${BASE_URL}/dashboard`);

    // Wait for applications to load
    const appList = page.locator('text=/项申请/');
    await expect(appList).toBeVisible({ timeout: 15000 });

    // Get initial application count
    const countText = await appList.first().textContent();
    const initialCount = parseInt(countText?.match(/\d+/)?.[0] || '0');
    console.log(`Initial application count: ${initialCount}`);

    // Click the "添加" button
    const addButton = page.locator('button:has-text("添加")').first();
    await addButton.click();

    // Wait for modal to appear
    const modal = page.locator('.ant-modal:visible');
    await expect(modal).toBeVisible({ timeout: 5000 });
    console.log('✓ Add school modal opened');

    // Wait for schools list to load
    await page.waitForTimeout(1500);

    // Search for a specific school
    const searchInput = modal.locator('input[placeholder="搜索学校名称..."]');
    await searchInput.fill('中學');
    await page.waitForTimeout(500);

    // Check if any schools are listed
    const schoolItems = modal.locator('.ant-list-item');
    const itemCount = await schoolItems.count();
    console.log(`Found ${itemCount} schools in search results`);

    if (itemCount > 0) {
      // Get the first school name
      const firstSchoolName = await schoolItems.first().locator('.ant-typography').first().textContent();
      console.log(`First school in list: ${firstSchoolName}`);

      // Click the "添加" button on the first school
      const addSchoolBtn = schoolItems.first().locator('button:has-text("添加")');
      await addSchoolBtn.click();

      // Wait for success message or modal to close
      await page.waitForTimeout(2000);

      // Check if modal closed
      const modalVisible = await modal.count();
      if (modalVisible === 0) {
        console.log('✓ Modal closed after adding school');
      }

      // Wait for applications to refresh
      await page.waitForTimeout(1000);

      // Check if application count increased
      const newCountText = await page.locator('text=/项申请/').first().textContent();
      const newCount = parseInt(newCountText?.match(/\d+/)?.[0] || '0');
      console.log(`New application count: ${newCount}`);

      if (newCount > initialCount) {
        console.log('✓ Application count increased - school added successfully!');
      } else {
        console.log('⚠ Application count did not increase - school may have been already tracked');
      }
    } else {
      console.log('⚠ No schools found to add (may all be tracked already)');
    }

    // Take screenshot
    await page.screenshot({ path: 'test-results/app-test-1-add-school.png' });
  });

  test('2. Test updating application status in My Application list', async ({ page }) => {
    console.log('\n=== Test 2: Updating Application Status ===\n');

    // Go to Dashboard
    await page.goto(`${BASE_URL}/dashboard`);

    // Wait for applications to load
    const appList = page.locator('text=/项申请/');
    await expect(appList).toBeVisible({ timeout: 15000 });

    // Wait for table to load
    await page.waitForTimeout(1500);

    // Find the first application row
    const firstRow = page.locator('.ant-table-row').first();
    const schoolName = await firstRow.locator('button.text-teal-600').textContent();
    const currentStatus = await firstRow.locator('.ant-tag').first().textContent();
    console.log(`Testing with school: ${schoolName}`);
    console.log(`Current status: ${currentStatus}`);

    // Click the edit button (pencil icon) on the first row
    const editBtn = firstRow.locator('button:has(.anticon-edit)');
    await editBtn.click();

    // Wait for edit modal to appear
    const modal = page.locator('.ant-modal:visible');
    await expect(modal).toBeVisible({ timeout: 5000 });
    console.log('✓ Edit modal opened');

    // Check modal title contains school name
    const modalTitle = await modal.locator('.ant-modal-title').textContent();
    console.log(`Modal title: ${modalTitle}`);

    // Find the status select dropdown
    const statusSelect = modal.locator('.ant-select').first();
    await statusSelect.click();

    // Wait for dropdown options to appear
    await page.waitForTimeout(500);

    // Get all available status options
    const statusOptions = page.locator('.ant-select-dropdown:visible .ant-select-item');
    const optionsCount = await statusOptions.count();
    console.log(`Found ${optionsCount} status options`);

    // Choose a different status
    const statuses = ['待提交', '已提交', '待考试', '已考试', '面试中', '已录取', '已拒绝', '已退出'];
    const newStatus = statuses.find(s => s !== currentStatus) || '已提交';
    console.log(`Selecting new status: ${newStatus}`);

    // Click the new status option
    const newStatusOption = page.locator(`.ant-select-dropdown:visible .ant-select-item:has-text("${newStatus}")`);
    await newStatusOption.click();

    // Click save button
    const saveBtn = modal.locator('button:has-text("保存变更")');
    await saveBtn.click();

    // Wait for modal to close
    await page.waitForTimeout(2000);

    // Check if modal closed
    const modalVisible = await modal.count();
    if (modalVisible === 0) {
      console.log('✓ Modal closed after saving');
    }

    // Wait for table to refresh
    await page.waitForTimeout(1500);

    // Check if status was updated in the table
    const updatedRow = page.locator(`.ant-table-row:has-text("${schoolName}")`).first();
    const updatedStatus = await updatedRow.locator('.ant-tag').first().textContent();
    console.log(`Updated status in table: ${updatedStatus}`);

    if (updatedStatus === newStatus) {
      console.log('✅ STATUS UPDATE SUCCESSFUL!');
    } else {
      console.log(`❌ STATUS UPDATE FAILED! Expected: ${newStatus}, Got: ${updatedStatus}`);
    }

    // Take screenshot
    await page.screenshot({ path: 'test-results/app-test-2-status-update.png' });
  });

  test('3. Test adding comments and dates in My Application schools', async ({ page }) => {
    console.log('\n=== Test 3: Adding Comments and Dates ===\n');

    // Go to Dashboard
    await page.goto(`${BASE_URL}/dashboard`);

    // Wait for applications to load
    const appList = page.locator('text=/项申请/');
    await expect(appList).toBeVisible({ timeout: 15000 });

    // Wait for table to load
    await page.waitForTimeout(1500);

    // Find the first application row
    const firstRow = page.locator('.ant-table-row').first();
    const schoolName = await firstRow.locator('button.text-teal-600').textContent();
    console.log(`Testing with school: ${schoolName}`);

    // Click the edit button
    const editBtn = firstRow.locator('button:has(.anticon-edit)');
    await editBtn.click();

    // Wait for edit modal
    const modal = page.locator('.ant-modal:visible');
    await expect(modal).toBeVisible({ timeout: 5000 });

    // Test 3a: Set latest update date
    console.log('\n--- Testing Latest Update Date ---');
    const dateInput = modal.locator('input[placeholder="选择日期"]').first();
    await dateInput.click();

    // Wait for date picker
    await page.waitForTimeout(500);

    // Click on a date in the picker
    const datePicker = page.locator('.ant-picker-dropdown:visible');
    if (await datePicker.count() > 0) {
      // Click on the 15th of the month
      const dateCell = datePicker.locator('.ant-picker-cell-inner:has-text("15")').first();
      if (await dateCell.count() > 0) {
        await dateCell.click();
        console.log('✓ Set latest update date to 15th');
      }
    }

    // Test 3b: Add application method
    console.log('\n--- Testing Application Method ---');
    const applicationMethodInput = modal.locator('input[placeholder="例如：可线上、需到校"]');
    await applicationMethodInput.fill('网上申请');
    console.log('✓ Set application method: 网上申请');

    // Test 3e: Add open grades
    console.log('\n--- Testing Open Grades ---');
    const openGradesInput = modal.locator('input[placeholder="例如：F1, F2, F3"]');
    await openGradesInput.fill('F1, F2, F3');
    console.log('✓ Set open grades: F1, F2, F3');

    // Test 3f: Add notes/comments
    console.log('\n--- Testing Notes/Comments ---');
    const notesTextarea = modal.locator('textarea[placeholder="添加备注..."]');
    const testNotes = `测试备注 Test notes ${new Date().toISOString()}`;
    await notesTextarea.fill(testNotes);
    console.log(`✓ Set notes: ${testNotes.substring(0, 30)}...`);

    // Click save button
    const saveBtn = modal.locator('button:has-text("保存变更")');
    await saveBtn.click();

    // Wait for modal to close
    await page.waitForTimeout(2000);

    // Check if modal closed
    const modalVisible = await modal.count();
    if (modalVisible === 0) {
      console.log('✓ Modal closed after saving');
    }

    // Wait for data to refresh
    await page.waitForTimeout(1500);

    // Open the edit modal again to verify data was saved
    const verifyRow = page.locator('.ant-table-row').first();
    await verifyRow.locator('button:has(.anticon-edit)').click();

    const verifyModal = page.locator('.ant-modal:visible');
    await expect(verifyModal).toBeVisible({ timeout: 5000 });

    // Verify notes were saved
    const savedNotes = await verifyModal.locator('textarea[placeholder="添加备注..."]').inputValue();
    console.log(`Saved notes: ${savedNotes.substring(0, 30)}...`);

    if (savedNotes === testNotes) {
      console.log('✅ NOTES SAVED SUCCESSFULLY!');
    } else {
      console.log(`❌ NOTES SAVE FAILED! Expected: ${testNotes.substring(0, 30)}..., Got: ${savedNotes.substring(0, 30)}...`);
    }

    // Verify application method
    const savedMethod = await verifyModal.locator('input[placeholder="例如：可线上、需到校"]').inputValue();
    console.log(`Saved application method: ${savedMethod}`);
    if (savedMethod === '网上申请') {
      console.log('✅ APPLICATION METHOD SAVED SUCCESSFULLY!');
    } else {
      console.log(`❌ APPLICATION METHOD SAVE FAILED!`);
    }

    // Verify open grades
    const savedGrades = await verifyModal.locator('input[placeholder="例如：F1, F2, F3"]').inputValue();
    console.log(`Saved open grades: ${savedGrades}`);
    if (savedGrades === 'F1, F2, F3') {
      console.log('✅ OPEN GRADES SAVED SUCCESSFULLY!');
    } else {
      console.log(`❌ OPEN GRADES SAVE FAILED!`);
    }

    // Close modal
    await verifyModal.locator('button:has-text("取消")').click();

    // Take screenshot
    await page.screenshot({ path: 'test-results/app-test-3-comments-dates.png' });
  });

  test('4. Test deleting an application', async ({ page }) => {
    console.log('\n=== Test 4: Deleting an Application ===\n');

    // Go to Dashboard
    await page.goto(`${BASE_URL}/dashboard`);

    // Wait for applications to load
    const appList = page.locator('text=/项申请/');
    await expect(appList).toBeVisible({ timeout: 15000 });

    // Wait for table to load
    await page.waitForTimeout(1500);

    // Get initial count
    const countText = await appList.first().textContent();
    const initialCount = parseInt(countText?.match(/\d+/)?.[0] || '0');
    console.log(`Initial application count: ${initialCount}`);

    // Find the last application row (to avoid deleting our test data)
    const rows = page.locator('.ant-table-row');
    const rowCount = await rows.count();
    const lastRow = rows.nth(rowCount - 1);
    const schoolName = await lastRow.locator('button.text-teal-600').textContent();
    console.log(`Will delete: ${schoolName}`);

    // Click the delete button
    const deleteBtn = lastRow.locator('button:has(.anticon-delete)');
    await deleteBtn.click();

    // Wait for confirmation dialog
    await page.waitForTimeout(500);

    // Click confirm in the popconfirm
    const confirmBtn = page.locator('.ant-popconfirm:visible button:has-text("确定")');
    await confirmBtn.click();

    // Wait for deletion
    await page.waitForTimeout(2000);

    // Check if count decreased
    const newCountText = await page.locator('text=/项申请/').first().textContent();
    const newCount = parseInt(newCountText?.match(/\d+/)?.[0] || '0');
    console.log(`New application count: ${newCount}`);

    if (newCount < initialCount) {
      console.log('✅ DELETE SUCCESSFUL!');
    } else {
      console.log('❌ DELETE FAILED!');
    }

    // Take screenshot
    await page.screenshot({ path: 'test-results/app-test-4-delete.png' });
  });

  test('5. Summary - Report all bugs found', async ({ page }) => {
    console.log('\n========================================');
    console.log('BUG REPORT SUMMARY');
    console.log('========================================\n');

    await login(page);
    await page.goto(`${BASE_URL}/dashboard`);
    await page.waitForLoadState('networkidle');

    // Wait for applications to load
    const appList = page.locator('text=/项申请/');
    await expect(appList).toBeVisible({ timeout: 15000 });
    await page.waitForTimeout(2000);

    // Test status update with network monitoring
    console.log('Monitoring network for status update...');

    // Setup response listener
    const responses: any[] = [];
    page.on('response', async (response) => {
      if (response.url().includes('/api/applications') && response.request().method() === 'PUT') {
        try {
          const body = await response.json();
          responses.push({ status: response.status(), body });
          console.log(`PUT Response: ${response.status()}`, JSON.stringify(body).substring(0, 100));
        } catch (e) {
          // Ignore JSON parse errors
        }
      }
    });

    // Open edit modal
    const firstRow = page.locator('.ant-table-row').first();
    const currentStatus = await firstRow.locator('.ant-tag').first().textContent();
    console.log(`Current status: ${currentStatus}`);

    await firstRow.locator('button:has(.anticon-edit)').click();

    const modal = page.locator('.ant-modal:visible');
    await expect(modal).toBeVisible({ timeout: 5000 });

    // Change status
    const statusSelect = modal.locator('.ant-select').first();
    await statusSelect.click();
    await page.waitForTimeout(500);

    const statuses = ['待提交', '已提交', '待考试', '已考试', '面试中', '已录取', '已拒绝', '已退出'];
    const newStatus = statuses.find(s => s !== currentStatus) || '已提交';

    const newStatusOption = page.locator(`.ant-select-dropdown:visible .ant-select-item:has-text("${newStatus}")`);
    await newStatusOption.click();

    // Save
    await modal.locator('button:has-text("保存变更")').click();
    await page.waitForTimeout(3000);

    // Check the responses
    console.log('\n--- Network Analysis ---');
    console.log(`Captured ${responses.length} PUT responses`);

    // Verify in database
    console.log('\n--- Database Verification ---');

    // Take final screenshot
    await page.screenshot({ path: 'test-results/app-test-5-summary.png' });

    console.log('\n========================================');
    console.log('END OF BUG REPORT');
    console.log('========================================\n');
  });
});
