/**
 * School Transfer Information Scraper
 *
 * Scrapes Hong Kong school websites for transfer student (插班) admission information.
 * Updates schools.json with openStatus and transferTime fields.
 *
 * Usage: npx playwright test tests/scrapers/transfer-scraper.spec.ts
 */

import { test } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';
import {
  normalizeUrl,
  findAdmissionLinks,
  tryAdmissionPaths,
  extractTransferInfo
} from './utils/extractors';
import type { SchoolForScraping, ScrapingResult, UpdateReport } from './utils/types';

// ES module equivalent of __dirname
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Configuration
const SCHOOLS_JSON_PATH = path.resolve(__dirname, '../../public/data/schools.json');
const RESULTS_DIR = path.resolve(__dirname, '../../scraper-results');
const DELAY_BETWEEN_SCHOOLS = 2000; // 2 seconds
const MAX_SCHOOLS = process.env.MAX_SCHOOLS ? parseInt(process.env.MAX_SCHOOLS) : 10;
const TARGET_BAND = process.env.TARGET_BAND || '2A';

// Load schools data
function loadSchools(): SchoolForScraping[] {
  if (!fs.existsSync(SCHOOLS_JSON_PATH)) {
    throw new Error(`Schools JSON not found at ${SCHOOLS_JSON_PATH}`);
  }

  const data = JSON.parse(fs.readFileSync(SCHOOLS_JSON_PATH, 'utf-8'));

  // Filter by band if specified, then limit
  const filtered = data.filter((s: SchoolForScraping & { band?: string }) => {
    // Include schools with websites
    return s.website && s.website.trim() !== '';
  });

  // Prioritize schools with target band
  const targetBand = filtered.filter((s: SchoolForScraping & { band?: string }) =>
    s.band === TARGET_BAND
  );

  // If we have enough target band schools, use those; otherwise use any
  const schools = targetBand.length >= MAX_SCHOOLS
    ? targetBand.slice(0, MAX_SCHOOLS)
    : filtered.slice(0, MAX_SCHOOLS);

  return schools;
}

// Save results to file
function saveResults(report: UpdateReport): void {
  if (!fs.existsSync(RESULTS_DIR)) {
    fs.mkdirSync(RESULTS_DIR, { recursive: true });
  }

  const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  const filename = `transfer-info-${timestamp}.json`;
  const filepath = path.join(RESULTS_DIR, filename);

  fs.writeFileSync(filepath, JSON.stringify(report, null, 2));
  console.log(`\nResults saved to: ${filepath}`);
}

// Main test
test.describe('School Transfer Info Scraper', () => {
  test.setTimeout(600000); // 10 minutes overall

  const schools = loadSchools();

  console.log(`\n${'═'.repeat(60)}`);
  console.log('SCHOOL TRANSFER INFO SCRAPER');
  console.log(`Started: ${new Date().toLocaleString('zh-CN')}`);
  console.log(`Target: ${schools.length} schools`);
  console.log(`${'═'.repeat(60)}\n`);

  const results: ScrapingResult[] = [];

  for (let i = 0; i < schools.length; i++) {
    const school = schools[i];

    test(`[${i + 1}/${schools.length}] ${school.name}`, async ({ page }) => {
      console.log(`\n[${i + 1}/${schools.length}] ${school.name}`);
      console.log(`  URL: ${school.website}`);

      const result: ScrapingResult = {
        schoolId: school.id,
        schoolName: school.name,
        website: school.website,
        scrapedAt: new Date().toISOString(),
        status: 'success',
        data: {
          openStatus: '',
          transferTime: '',
        }
      };

      try {
        // Normalize URL
        const url = normalizeUrl(school.website);
        if (!url) {
          result.status = 'failed';
          result.error = 'Invalid website URL';
          console.log(`  ✗ Invalid URL`);
          results.push(result);
          return;
        }

        // Navigate to school website
        await page.goto(url, {
          timeout: 30000,
          waitUntil: 'domcontentloaded'
        });

        // Wait a bit for dynamic content
        await page.waitForTimeout(1000);

        // Find admission links
        const admissionLinks = await findAdmissionLinks(page, url);

        if (admissionLinks.length > 0) {
          console.log(`  → Found admission link: ${admissionLinks[0]}`);

          // Visit the first admission link
          try {
            await page.goto(admissionLinks[0], {
              timeout: 20000,
              waitUntil: 'domcontentloaded'
            });
            await page.waitForTimeout(1000);
            result.data.admissionUrl = admissionLinks[0];
          } catch {
            console.log(`  ⚠ Could not navigate to admission page, staying on main page`);
          }
        } else {
          // Try common admission paths
          const admissionPath = await tryAdmissionPaths(page, url);
          if (admissionPath) {
            console.log(`  → Found admission path: ${admissionPath}`);
            try {
              await page.goto(admissionPath, {
                timeout: 20000,
                waitUntil: 'domcontentloaded'
              });
              await page.waitForTimeout(1000);
              result.data.admissionUrl = admissionPath;
            } catch {
              console.log(`  ⚠ Could not navigate to admission path`);
            }
          }
        }

        // Extract transfer information from current page
        const info = await extractTransferInfo(page, url);

        if (!info.found) {
          result.status = 'no_info';
          console.log(`  ⚠ No transfer info found`);
        } else {
          result.data.openStatus = info.openStatus;
          result.data.transferTime = info.transferTime;
          result.data.details = info.details;

          console.log(`  → Status: ${info.openStatus}`);
          console.log(`  → Transfer time: ${info.transferTime || 'Not found'}`);

          // Check if this is an update
          const oldStatus = school.openStatus || '';
          if (oldStatus !== info.openStatus) {
            (result.data as { updated?: boolean }).updated = true;
            console.log(`  ✓ Updated (was: ${oldStatus || 'empty'})`);
          } else {
            console.log(`  → No change`);
          }
        }

      } catch (error) {
        result.status = 'failed';
        result.error = error instanceof Error ? error.message : 'Unknown error';
        console.log(`  ✗ Error: ${result.error}`);
      }

      results.push(result);

      // Add delay between schools
      if (i < schools.length - 1) {
        await page.waitForTimeout(DELAY_BETWEEN_SCHOOLS);
      }
    });
  }

  // After all tests, save results
  test.afterAll(() => {
    const updated = results.filter(r => r.status === 'success' && (r.data as { updated?: boolean }).updated);
    const noChange = results.filter(r => r.status === 'success' && !(r.data as { updated?: boolean }).updated);
    const failed = results.filter(r => r.status === 'failed');

    console.log(`\n${'═'.repeat(60)}`);
    console.log('SUMMARY');
    console.log(`${'═'.repeat(60)}`);
    console.log(`Total processed: ${results.length}`);
    console.log(`Updated: ${updated.length}`);
    console.log(`No change: ${noChange.length}`);
    console.log(`Failed: ${failed.length}`);
    console.log(`No info: ${results.filter(r => r.status === 'no_info').length}`);

    if (updated.length > 0) {
      console.log('\nUpdated schools:');
      for (const r of updated) {
        console.log(`  - ${r.schoolName}: ${r.data.openStatus}, ${r.data.transferTime}`);
      }
    }

    const report: UpdateReport = {
      timestamp: new Date().toISOString(),
      totalProcessed: results.length,
      updated: updated.map(r => r.schoolName),
      noChange: noChange.map(r => r.schoolName),
      failed: failed.map(r => r.schoolName),
      results
    };

    saveResults(report);
  });
});
