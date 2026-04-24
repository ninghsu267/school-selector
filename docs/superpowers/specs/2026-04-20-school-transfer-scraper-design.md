# School Transfer Information Scraper Design

## Overview

Automated system to scrape Hong Kong school websites for transfer student (插班) admission information and update the school database.

## Problem Statement

The school-selector application needs up-to-date information about:

- **開放情況** (openStatus): Whether the school is accepting transfer applications

- **插班時間** (transferTime): The application period/deadline

Currently this data is manually maintained. This design automates the scraping process using Playwright.

## Architecture

```
school-selector/
├── playwright.config.ts              # Playwright configuration
├── tests/
│   └── scrapers/
│       ├── transfer-scraper.spec.ts  # Main scraper test
│       └── utils/
│           ├── keywords.ts           # Search keywords (Chinese/English)
│           ├── extractors.ts         # Info extraction logic
│           └── types.ts              # TypeScript interfaces
├── scripts/
│   ├── run-scraper.ts                # Execute scraper and process results
│   └── update-schools.ts             # Update schools.json from results
└── scraper-results/                  # Output directory
    ├── logs/                         # Execution logs
    └── updates/                      # JSON update files
```

## Components

### 1. Keywords Module (`tests/scrapers/utils/keywords.ts`)

Chinese keywords (primary focus):

```typescript
export const TRANSFER_KEYWORDS = {
  // Primary - most specific
  primary: ['插班', '轉校', '中一插班', '中二插班', '中三插班'],

  // Secondary - broader admission terms
  secondary: ['入學申請', '招生', '報名', '申請', '截止'],

  // Link text patterns to look for
  linkPatterns: ['入學', '招生', '申請', '插班生', '轉學'],

  // English fallback
  english: ['Admission', 'Transfer', 'Application', 'Enrollment']
};

export const STATUS_KEYWORDS = {
  open: ['已開放', '接受申請', '開放申請', '現正接受', '全年接受'],
  closed: ['已截止', '暫停', '已結束', '額滿'],
  pending: ['暫未開放', '稍後公佈', '敬請留意']
};
```

### 2. Types (`tests/scrapers/utils/types.ts`)

```typescript
export interface ScrapingResult {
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
  };
  error?: string;
}

export interface UpdateReport {
  timestamp: string;
  totalProcessed: number;
  updated: string[];
  noChange: string[];
  failed: string[];
  results: ScrapingResult[];
}

export interface NewsItem {
  id: string;
  type: 'transfer_update';
  schoolName: string;
  schoolId: string;
  oldStatus: string;
  newStatus: string;
  oldTransferTime: string;
  newTransferTime: string;
  timestamp: number;
}
```

### 3. Extractors (`tests/scrapers/utils/extractors.ts`)

```typescript
export function extractTransferInfo(page: Page): Promise<{
  openStatus: string;
  transferTime: string;
  admissionUrl?: string;
}>;

export function findAdmissionLinks(page: Page): Promise<string[]>;

export function parseStatusText(text: string): {
  openStatus: string;
  transferTime: string;
};
```

### 4. Main Scraper (`tests/scrapers/transfer-scraper.spec.ts`)

```typescript
import { test, expect } from '@playwright/test';
import { TRANSFER_KEYWORDS, STATUS_KEYWORDS } from './utils/keywords';
import { extractTransferInfo, findAdmissionLinks } from './utils/extractors';

test.describe('School Transfer Info Scraper', () => {
  const schools = getSchoolsByBand('2A').slice(0, 10);

  for (const school of schools) {
    test(`scrape ${school.name}`, async ({ page }) => {
      // 1. Navigate to school website
      // 2. Search for admission links
      // 3. Extract transfer info
      // 4. Save result to file
    });
  }
});
```

### 5. Update Script (`scripts/run-scraper.ts`)

```typescript
// Main orchestration script
async function main() {
  // 1. Run Playwright scraper
  // 2. Read results
  // 3. Compare with existing data
  // 4. Update schools.json
  // 5. Generate news items
  // 6. Print summary log
}
```

## Scraping Strategy

### Per-School Flow

```
┌─────────────────────────────────────┐
│ Navigate to school website          │
└──────────────┬──────────────────────┘
               ▼
┌─────────────────────────────────────┐
│ Search homepage for keywords        │
│ - Check navigation menus            │
│ - Check page content                │
│ - Check announcements section       │
└──────────────┬──────────────────────┘
               ▼
┌─────────────────────────────────────┐
│ Found admission links?              │
│ YES → Follow to admission page      │
│ NO  → Check common paths:           │
│       /admission, /入學, /招生      │
└──────────────┬──────────────────────┘
               ▼
┌─────────────────────────────────────┐
│ Extract transfer information        │
│ - Look for status keywords          │
│ - Look for dates/deadlines          │
│ - Capture relevant text             │
└──────────────┬──────────────────────┘
               ▼
┌─────────────────────────────────────┐
│ Save result to JSON file            │
└─────────────────────────────────────┘
```

### Rate Limiting

- Sequential execution (one school at a time)

- 2-3 second delay between requests

- Respect robots.txt where available

- 60 second timeout per school

### Error Handling

| Error Type              | Handling                              |
| ----------------------- | ------------------------------------- |
| Navigation timeout      | Mark as failed, continue to next      |
| No website URL          | Skip, log warning                     |
| No admission info found | Mark as "no_info", keep existing data |
| Network error           | Retry once, then mark as failed       |

## Data Updates

### schools.json Update Logic

```typescript
function updateSchoolData(school: School, result: ScrapingResult): boolean {
  const hasChanges =
    school.openStatus !== result.data.openStatus ||
    school.transferTime !== result.data.transferTime;

  if (hasChanges && result.status === 'success') {
    school.openStatus = result.data.openStatus;
    school.transferTime = result.data.transferTime;
    return true;
  }
  return false;
}
```

### News Item Generation

When a school's transfer info changes:

```typescript
function createNewsItem(school: School, result: ScrapingResult): NewsItem {
  return {
    id: `news-${Date.now()}-${school.id}`,
    type: 'transfer_update',
    schoolName: school.name,
    schoolId: school.id,
    oldStatus: school.openStatus,
    newStatus: result.data.openStatus,
    oldTransferTime: school.transferTime,
    newTransferTime: result.data.transferTime,
    timestamp: Date.now()
  };
}
```

News items are stored in a new activity type and displayed in the dashboard.

## Output Format

### Log Output

```
═══════════════════════════════════════════════════════════
SCHOOL TRANSFER INFO SCRAPER
Started: 2026-04-20 22:30:00
Target: 10 schools with band 2A
═══════════════════════════════════════════════════════════

[1/10] 培僑中學
  URL: https://www.pkms.edu.hk
  → Found admission link: https://admission.pkms.edu.hk/event/1209
  → Status: 已開放
  → Transfer time: 2026年5月接受申請
  ✓ Updated (was: 暂未開放)

[2/10] 顯理中學
  URL: https://www.henrietta.edu.hk
  → No admission links found
  → No changes detected
  ⚠ Skipped

[3/10] 香港真光書院
  URL: http://www.hktlc.edu.hk
  → Error: Navigation timeout
  ✗ Failed

...

═══════════════════════════════════════════════════════════
SUMMARY
═══════════════════════════════════════════════════════════
Total processed: 10
Updated: 4
No change: 4
Failed: 2

Updated schools:
  - 培僑中學: 暂未開放 → 已開放
  - 陳瑞祺喇沙書院: "" → 已開放
  - 保良局胡忠中學: "" → 已開放
  - 樂善堂顧超文中學: 已開放 → 已開放 (time updated)

Results saved to: scraper-results/2026-04-20-22-30-00.json
═══════════════════════════════════════════════════════════
```

## Playwright Configuration

```typescript
// playwright.config.ts
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests/scrapers',
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: 0,
  workers: 1,  // Single worker for sequential execution
  reporter: [
    ['list'],
    ['json', { outputFile: 'scraper-results/logs/test-results.json' }]
  ],
  use: {
    baseURL: '',
    trace: 'on-first-retry',
    screenshot: 'off',
    video: 'off',
    headless: true,
    locale: 'zh-HK',
    viewport: { width: 1280, height: 720 },
    actionTimeout: 10000,
    navigationTimeout: 30000,
  },
  timeout: 60000,
  expect: {
    timeout: 5000
  },
  projects: [
    {
      name: 'scraper',
      testMatch: /transfer-scraper\.spec\.ts/,
    },
  ],
});
```

## Execution

```bash
# Run scraper for first 10 schools with 2A band
npm run scrape:transfer

# Or directly with Playwright
npx playwright test --project=scraper
```

## Dependencies

Already in project:

- `@playwright/test`: ^1.59.1

- `playwright`: ^1.59.1

Additional needed:

- None (using built-in fs/path for file operations)

## Files to Create

1. `playwright.config.ts` - Configuration

2. `tests/scrapers/utils/keywords.ts` - Keywords module

3. `tests/scrapers/utils/types.ts` - TypeScript types

4. `tests/scrapers/utils/extractors.ts` - Extraction logic

5. `tests/scrapers/transfer-scraper.spec.ts` - Main scraper test

6. `scripts/run-scraper.ts` - Orchestration script

7. `scraper-results/.gitkeep` - Output directory

## Success Criteria

- [ ] Scrapes 10 schools with 2A band

- [ ] Extracts openStatus and transferTime accurately

- [ ] Updates schools.json with new information

- [ ] Generates news items for dashboard

- [ ] Prints detailed execution log

- [ ] Handles errors gracefully (timeouts, missing info)

- [ ] Runs via `npm run scrape:transfer`