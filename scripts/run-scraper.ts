#!/usr/bin/env npx ts-node --esm
/**
 * School Transfer Scraper Runner
 *
 * Runs the Playwright scraper and updates schools.json with results.
 *
 * Usage: npm run scrape:transfer
 *
 * Options:
 *   MAX_SCHOOLS=20 - Maximum number of schools to scrape
 *   TARGET_BAND=2A  - Filter schools by band
 */

import { execSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ROOT_DIR = path.resolve(__dirname, '..');
const SCHOOLS_JSON_PATH = path.join(ROOT_DIR, 'public/data/schools.json');
const RESULTS_DIR = path.join(ROOT_DIR, 'scraper-results');

interface ScrapingResult {
  schoolId: string;
  schoolName: string;
  website: string;
  scrapedAt: string;
  status: 'success' | 'no_info' | 'failed';
  data: {
    openStatus: string;
    transferTime: string;
    admissionUrl?: string;
    details?: string;
    updated?: boolean;
  };
  error?: string;
}

interface UpdateReport {
  timestamp: string;
  totalProcessed: number;
  updated: string[];
  noChange: string[];
  failed: string[];
  results: ScrapingResult[];
}

interface School {
  id: string;
  name: string;
  website: string;
  openStatus?: string;
  transferTime?: string;
  admissionUrl?: string;
  [key: string]: unknown;
}

/**
 * Find the most recent results file
 */
function findLatestResults(): string | null {
  if (!fs.existsSync(RESULTS_DIR)) {
    return null;
  }

  const files = fs.readdirSync(RESULTS_DIR)
    .filter(f => f.startsWith('transfer-info-') && f.endsWith('.json'))
    .sort()
    .reverse();

  return files.length > 0 ? path.join(RESULTS_DIR, files[0]) : null;
}

/**
 * Run the Playwright scraper
 */
function runScraper(): void {
  console.log('\n🚀 Running Playwright scraper...\n');

  const maxSchools = process.env.MAX_SCHOOLS || '10';
  const targetBand = process.env.TARGET_BAND || '2A';

  try {
    execSync(
      `npx playwright test tests/scrapers/transfer-scraper.spec.ts --project=scraper`,
      {
        cwd: ROOT_DIR,
        stdio: 'inherit',
        env: {
          ...process.env,
          MAX_SCHOOLS: maxSchools,
          TARGET_BAND: targetBand
        }
      }
    );
  } catch (error) {
    // Playwright may exit with non-zero even if tests pass
    console.log('\n⚠ Scraper completed with warnings');
  }
}

/**
 * Update schools.json with scraped results
 */
function updateSchools(resultsFile: string): number {
  console.log(`\n📝 Processing results from ${path.basename(resultsFile)}...`);

  const report: UpdateReport = JSON.parse(fs.readFileSync(resultsFile, 'utf-8'));
  const schools: School[] = JSON.parse(fs.readFileSync(SCHOOLS_JSON_PATH, 'utf-8'));

  // Create a map for quick lookup
  const schoolMap = new Map(schools.map(s => [s.id, s]));

  let updateCount = 0;

  for (const result of report.results) {
    if (result.status !== 'success') continue;

    const school = schoolMap.get(result.schoolId);
    if (!school) {
      console.log(`  ⚠ School not found: ${result.schoolName}`);
      continue;
    }

    const hasChanges =
      school.openStatus !== result.data.openStatus ||
      school.transferTime !== result.data.transferTime;

    if (hasChanges && result.data.openStatus) {
      school.openStatus = result.data.openStatus;
      school.transferTime = result.data.transferTime;
      if (result.data.admissionUrl) {
        school.admissionUrl = result.data.admissionUrl;
      }
      updateCount++;
      console.log(`  ✓ Updated: ${school.name}`);
      console.log(`    → ${result.data.openStatus}, ${result.data.transferTime}`);
    }
  }

  if (updateCount > 0) {
    // Write updated schools.json
    fs.writeFileSync(SCHOOLS_JSON_PATH, JSON.stringify(schools, null, 2));
    console.log(`\n✅ Updated ${updateCount} schools in schools.json`);
  } else {
    console.log('\n📋 No updates needed');
  }

  return updateCount;
}

/**
 * Main function
 */
async function main(): Promise<void> {
  console.log('═══════════════════════════════════════════════════════════');
  console.log('SCHOOL TRANSFER INFO SCRAPER RUNNER');
  console.log('═══════════════════════════════════════════════════════════');

  // Run scraper
  runScraper();

  // Find and process results
  const resultsFile = findLatestResults();

  if (!resultsFile) {
    console.error('\n❌ No results file found');
    process.exit(1);
  }

  // Update schools.json
  const updateCount = updateSchools(resultsFile);

  console.log('\n═══════════════════════════════════════════════════════════');
  console.log('DONE');
  console.log('═══════════════════════════════════════════════════════════\n');

  process.exit(updateCount > 0 ? 0 : 0);
}

main().catch(console.error);
