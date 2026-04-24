# School Transfer Information Updater Agent Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build an automated agent that scrapes school websites to find transfer student admission information, stores pending updates for review, and saves approved changes to the database with News notifications.

**Architecture:** A Playwright-based scraper service that scans schools, extracts transfer info, and stores updates in a review queue. A UI component allows manual approval/rejection before saving to the main database.

**Tech Stack:** Playwright, React, TypeScript, IndexedDB

---

## File Structure

```
src/
├── types/index.ts                    # Add SchoolUpdate type, extend ActivityType
├── lib/
│   ├── db.ts                         # Add school update functions, updateSchool
│   └── school-scraper.ts             # NEW - Playwright scraper service
├── components/
│   └── updates/
│       └── UpdateCard.tsx            # NEW - Single update review card
├── pages/
│   └── SchoolUpdates.tsx             # NEW - Main review page
└── App.tsx                           # Add route for SchoolUpdates
```

---

## Chunk 1: Type Definitions & Database Updates

### Task 1: Update Types

**Files:**
- Modify: `src/types/index.ts`

- [ ] **Step 1: Add SchoolUpdate interface**

Add after line 62:

```typescript
// School Update for review queue
export interface SchoolUpdate {
  id: string;
  schoolId: string;
  schoolName: string;
  website: string;
  currentOpenStatus: string;
  currentTransferTime: string;
  newOpenStatus: string | null;
  newTransferTime: string | null;
  extractedInfo: string;
  timestamp: number;
  status: 'pending' | 'approved' | 'rejected';
}
```

- [ ] **Step 2: Extend ActivityType**

Modify line 52:
```typescript
export type ActivityType = 'picked' | 'status_updated' | 'school_info_updated';
```

### Task 2: Update Database

**Files:**
- Modify: `src/lib/db.ts`

- [ ] **Step 1: Add import for types**

Add to imports:
```typescript
import type { School, Application, ApplicationStatus, DashboardStats, ApplicationActivity, SchoolUpdate } from '../types';
```

- [ ] **Step 2: Add school updates to DB schema**

Find the `SchoolTrackerDB` interface and add:
```typescript
schoolUpdates: {
  key: string;
  value: SchoolUpdate;
  indexes: {
    'by-status': string;
    'by-school': string;
  };
};
```

- [ ] **Step 3: Increment DB version**

Change `DB_VERSION` from 2 to 3

- [ ] **Step 4: Add upgrade logic for schoolUpdates store**

In the `upgrade` function, add:
```typescript
// School Updates store (v3+)
if (oldVersion < 3 && !db.objectStoreNames.contains('schoolUpdates')) {
  const updateStore = db.createObjectStore('schoolUpdates', { keyPath: 'id' });
  updateStore.createIndex('by-status', 'status');
  updateStore.createIndex('by-school', 'schoolId');
}
```

- [ ] **Step 5: Add updateSchool function**

Add at end of db.ts:
```typescript
// School update operations
export async function updateSchool(school: School): Promise<void> {
  const db = await getDB();
  await db.put('schools', school);
}

export async function addSchoolUpdate(update: SchoolUpdate): Promise<void> {
  const db = await getDB();
  await db.put('schoolUpdates', update);
}

export async function getSchoolUpdatesByStatus(status: 'pending' | 'approved' | 'rejected'): Promise<SchoolUpdate[]> {
  const db = await getDB();
  return db.getAllFromIndex('schoolUpdates', 'by-status', status);
}

export async function getAllSchoolUpdates(): Promise<SchoolUpdate[]> {
  const db = await getDB();
  return db.getAll('schoolUpdates');
}

export async function deleteSchoolUpdate(id: string): Promise<void> {
  const db = await getDB();
  await db.delete('schoolUpdates', id);
}

export async function updateSchoolUpdate(update: SchoolUpdate): Promise<void> {
  const db = await getDB();
  await db.put('schoolUpdates', update);
}
```

---

## Chunk 2: Scraper Service

### Task 3: Create School Scraper

**Files:**
- Create: `src/lib/school-scraper.ts`

- [ ] **Step 1: Create the scraper service**

```typescript
import { chromium, type Browser, type Page } from 'playwright';

// Search patterns for finding admission links
const ADMISSION_LINK_PATTERNS = [
  '入学', '申请', 'Admission', 'Apply', '插班', '收生', '入讀', '招生'
];

// Keywords indicating transfer student info on page
const TRANSFER_KEYWORDS = [
  '插班生', '转校', '中一申请', '入读', '入学申请', '入学资料', 
  '插班', '转读', '入学手续', '申请资格'
];

// Status indicators
const OPEN_INDICATORS = ['开放', '接受', '报名', '可申请', '现在申请', '立即申请'];
const CLOSED_INDICATORS = ['已截止', '暂停', '暂未', '尚未开放', '不接受申请'];

interface ScrapedSchoolInfo {
  openStatus: string;
  transferTime: string;
  extractedInfo: string;
  found: boolean;
}

let browser: Browser | null = null;

async function getBrowser(): Promise<Browser> {
  if (!browser) {
    browser = await chromium.launch({ headless: true });
  }
  return browser;
}

async function closeBrowser(): Promise<void> {
  if (browser) {
    await browser.close();
    browser = null;
  }
}

function normalizeUrl(website: string): string {
  if (!website) return '';
  let url = website.trim();
  if (!url.startsWith('http://') && !url.startsWith('https://')) {
    url = 'https://' + url;
  }
  return url;
}

async function findAdmissionLink(page: Page, baseUrl: string): Promise<string | null> {
  // Try to find links in the page matching admission patterns
  for (const pattern of ADMISSION_LINK_PATTERNS) {
    try {
      const links = await page.locator(`a:has-text("${pattern}")`).all();
      for (const link of links) {
        const href = await link.getAttribute('href');
        if (href) {
          // Convert relative URL to absolute
          if (href.startsWith('/')) {
            const urlObj = new URL(baseUrl);
            return `${urlObj.protocol}//${urlObj.host}${href}`;
          } else if (href.startsWith('http')) {
            return href;
          }
        }
      }
    } catch {
      // Continue to next pattern
    }
  }
  
  // Try common admission URL paths
  const commonPaths = [
    '/admission', '/apply', '/入学', '/申请', '/招生',
    '/admission.html', '/apply.html', '/enrollment'
  ];
  
  for (const path of commonPaths) {
    try {
      const testUrl = new URL(baseUrl).origin + path;
      const response = await page.request.get(testUrl);
      if (response.ok()) {
        return testUrl;
      }
    } catch {
      // Continue
    }
  }
  
  return null;
}

function determineOpenStatus(text: string): string {
  const lowerText = text.toLowerCase();
  
  for (const indicator of CLOSED_INDICATORS) {
    if (lowerText.includes(indicator.toLowerCase())) {
      return '暂未开放';
    }
  }
  
  for (const indicator of OPEN_INDICATORS) {
    if (lowerText.includes(indicator.toLowerCase())) {
      return '已开放';
    }
  }
  
  return '需检查';
}

function extractTransferTime(text: string): string {
  // Look for date patterns
  const datePatterns = [
    /(\d{1,2})[月]/g,
    /(\d{4})[年]/g,
    /(202[4-9])/g,
    /(\d{1,2}\/\d{1,2})/g
  ];
  
  const foundDates: string[] = [];
  for (const pattern of datePatterns) {
    const matches = text.match(pattern);
    if (matches) {
      foundDates.push(...matches);
    }
  }
  
  if (foundDates.length > 0) {
    return foundDates.join(', ');
  }
  
  // Look for month references
  const months = ['一月', '二月', '三月', '四月', '五月', '六月', 
                  '七月', '八月', '九月', '十月', '十一月', '十二月',
                  '1月', '2月', '3月', '4月', '5月', '6月',
                  '7月', '8月', '9月', '10月', '11月', '12月'];
  
  for (const month of months) {
    if (text.includes(month)) {
      return `约${month}月`;
    }
  }
  
  return '';
}

export async function scrapeSchoolInfo(website: string, schoolName: string): Promise<ScrapedSchoolInfo> {
  const normalizedUrl = normalizeUrl(website);
  
  if (!normalizedUrl) {
    return {
      openStatus: '需检查',
      transferTime: '',
      extractedInfo: '网站URL无效',
      found: false
    };
  }
  
  let page: Page | null = null;
  
  try {
    const browser = await getBrowser();
    page = await browser.newPage();
    
    // Visit school website
    await page.goto(normalizedUrl, { timeout: 15000, waitUntil: 'domcontentloaded' });
    
    // Find admission link
    const admissionUrl = await findAdmissionLink(page, normalizedUrl);
    
    let admissionText = '';
    
    if (admissionUrl) {
      // Visit admission page
      try {
        await page.goto(admissionUrl, { timeout: 15000, waitUntil: 'domcontentloaded' });
      } catch {
        // Stay on main page if admission link fails
      }
    }
    
    // Get page text content
    admissionText = await page.textContent('body') || '';
    
    // Also get from main page if nothing from admission
    if (!admissionText.trim()) {
      await page.goto(normalizedUrl, { timeout: 15000, waitUntil: 'domcontentloaded' });
      admissionText = await page.textContent('body') || '';
    }
    
    // Check for transfer keywords
    let foundTransferInfo = false;
    for (const keyword of TRANSFER_KEYWORDS) {
      if (admissionText.toLowerCase().includes(keyword.toLowerCase())) {
        foundTransferInfo = true;
        break;
      }
    }
    
    if (!foundTransferInfo) {
      return {
        openStatus: '需检查',
        transferTime: '',
        extractedInfo: '未找到插班相关信息',
        found: false
      };
    }
    
    // Extract information
    const openStatus = determineOpenStatus(admissionText);
    const transferTime = extractTransferTime(admissionText);
    
    // Get relevant section (first 2000 chars)
    const relevantInfo = admissionText.slice(0, 2000);
    
    return {
      openStatus,
      transferTime,
      extractedInfo: relevantInfo,
      found: true
    };
    
  } catch (error) {
    return {
      openStatus: '需检查',
      transferTime: '',
      extractedInfo: `访问错误: ${error instanceof Error ? error.message : '未知错误'}`,
      found: false
    };
  } finally {
    if (page) {
      await page.close();
    }
  }
}

export async function cleanupScraper(): Promise<void> {
  await closeBrowser();
}
```

---

## Chunk 3: UI Components

### Task 4: Create UpdateCard Component

**Files:**
- Create: `src/components/updates/UpdateCard.tsx`

- [ ] **Step 1: Create the UpdateCard component**

```typescript
import { Button, Card, Tag, Typography } from 'antd';
import type { SchoolUpdate } from '../../types';

const { Text, Paragraph } = Typography;

interface UpdateCardProps {
  update: SchoolUpdate;
  onApprove: (id: string) => void;
  onReject: (id: string) => void;
  loading?: boolean;
}

export default function UpdateCard({ update, onApprove, onReject, loading }: UpdateCardProps) {
  const hasChanges = update.newOpenStatus || update.newTransferTime;
  
  return (
    <Card 
      size="small" 
      className="mb-4"
      title={
        <div className="flex items-center justify-between">
          <span className="font-medium">{update.schoolName}</span>
          <Tag color={update.status === 'pending' ? 'orange' : update.status === 'approved' ? 'green' : 'red'}>
            {update.status === 'pending' ? '待审核' : update.status === 'approved' ? '已批准' : '已拒绝'}
          </Tag>
        </div>
      }
    >
      <div className="space-y-3">
        <div className="text-sm">
          <Text type="secondary">网站: </Text>
          <a href={update.website} target="_blank" rel="noopener noreferrer">
            {update.website}
          </a>
        </div>
        
        {hasChanges && (
          <div className="bg-gray-50 p-3 rounded">
            <div className="grid grid-cols-2 gap-2 text-sm">
              <div>
                <Text type="secondary">当前开放情况:</Text>
                <div className="font-medium">{update.currentOpenStatus || '-'}</div>
              </div>
              <div>
                <Text type="secondary">新开放情况:</Text>
                <div className="font-medium text-green-600">{update.newOpenStatus || '-'}</div>
              </div>
              <div>
                <Text type="secondary">当前插班时间:</Text>
                <div className="font-medium">{update.currentTransferTime || '-'}</div>
              </div>
              <div>
                <Text type="secondary">新插班时间:</Text>
                <div className="font-medium text-green-600">{update.newTransferTime || '-'}</div>
              </div>
            </div>
          </div>
        )}
        
        {update.extractedInfo && (
          <div>
            <Text type="secondary" className="text-xs">提取的信息:</Text>
            <Paragraph 
              ellipsis={{ rows: 3 }} 
              className="text-xs bg-gray-50 p-2 rounded mt-1 mb-2"
            >
              {update.extractedInfo}
            </Paragraph>
          </div>
        )}
        
        <div className="text-xs text-gray-400">
          扫描时间: {new Date(update.timestamp).toLocaleString('zh-CN')}
        </div>
        
        {update.status === 'pending' && (
          <div className="flex gap-2">
            <Button 
              type="primary" 
              size="small" 
              onClick={() => onApprove(update.id)}
              loading={loading}
            >
              批准
            </Button>
            <Button 
              size="small" 
              onClick={() => onReject(update.id)}
              loading={loading}
            >
              拒绝
            </Button>
          </div>
        )}
      </div>
    </Card>
  );
}
```

### Task 5: Create SchoolUpdates Page

**Files:**
- Create: `src/pages/SchoolUpdates.tsx`

- [ ] **Step 1: Create the SchoolUpdates page**

```typescript
import { useEffect, useState } from 'react';
import { Button, Card, Empty, Progress, Typography, message } from 'antd';
import { SyncOutlined, CheckOutlined, CloseOutlined } from '@ant-design/icons';
import UpdateCard from '../components/updates/UpdateCard';
import { 
  getAllSchools, 
  getAllSchoolUpdates, 
  updateSchool, 
  updateSchoolUpdate,
  addActivity,
  deleteSchoolUpdate 
} from '../lib/db';
import { scrapeSchoolInfo, cleanupScraper } from '../lib/school-scraper';
import type { School, SchoolUpdate, ApplicationActivity } from '../types';

const { Title, Text } = Typography;

export default function SchoolUpdates() {
  const [updates, setUpdates] = useState<SchoolUpdate[]>([]);
  const [schools, setSchools] = useState<School[]>([]);
  const [loading, setLoading] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [progress, setProgress] = useState({ current: 0, total: 0 });
  const [processingId, setProcessingId] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    const [schoolsData, updatesData] = await Promise.all([
      getAllSchools(),
      getAllSchoolUpdates()
    ]);
    setSchools(schoolsData);
    setUpdates(updatesData.filter(u => u.status === 'pending'));
    setLoading(false);
  };

  useEffect(() => {
    loadData();
    return () => {
      cleanupScraper();
    };
  }, []);

  const handleScan = async () => {
    setScanning(true);
    setProgress({ current: 0, total: schools.length });
    
    for (let i = 0; i < schools.length; i++) {
      const school = schools[i];
      setProgress({ current: i + 1, total: schools.length });
      
      try {
        const result = await scrapeSchoolInfo(school.website, school.name);
        
        const update: SchoolUpdate = {
          id: `update-${school.id}-${Date.now()}`,
          schoolId: school.id,
          schoolName: school.name,
          website: school.website,
          currentOpenStatus: school.openStatus,
          currentTransferTime: school.transferTime,
          newOpenStatus: result.openStatus,
          newTransferTime: result.transferTime,
          extractedInfo: result.extractedInfo,
          timestamp: Date.now(),
          status: 'pending'
        };
        
        // Use IndexedDB directly since we haven't added addSchoolUpdate yet
        const db = await import('../lib/db').then(m => m.getDB());
        await db.put('schoolUpdates', update);
        
      } catch (error) {
        console.error(`Error scanning ${school.name}:`, error);
      }
    }
    
    setScanning(false);
    await loadData();
    message.success('扫描完成');
  };

  const handleApprove = async (updateId: string) => {
    setProcessingId(updateId);
    
    try {
      const update = updates.find(u => u.id === updateId);
      if (!update) return;
      
      // Find and update the school
      const school = schools.find(s => s.id === update.schoolId);
      if (school) {
        if (update.newOpenStatus) {
          school.openStatus = update.newOpenStatus;
        }
        if (update.newTransferTime) {
          school.transferTime = update.newTransferTime;
        }
        
        await updateSchool(school);
        
        // Add News activity
        const activity: ApplicationActivity = {
          id: `activity-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          applicationId: '',
          schoolName: school.name,
          activityType: 'school_info_updated',
          newStatus: update.newOpenStatus || '',
          timestamp: Date.now()
        };
        await addActivity(activity);
        
        // Dispatch refresh event
        window.dispatchEvent(new Event('refresh-news'));
      }
      
      // Mark update as approved
      update.status = 'approved';
      await updateSchoolUpdate(update);
      
      message.success('已批准更新');
      await loadData();
      
    } catch (error) {
      message.error('批准失败');
      console.error(error);
    } finally {
      setProcessingId(null);
    }
  };

  const handleReject = async (updateId: string) => {
    setProcessingId(updateId);
    
    try {
      const update = updates.find(u => u.id === updateId);
      if (update) {
        update.status = 'rejected';
        await updateSchoolUpdate(update);
      }
      
      message.success('已拒绝');
      await loadData();
      
    } catch (error) {
      message.error('拒绝失败');
      console.error(error);
    } finally {
      setProcessingId(null);
    }
  };

  const handleApproveAll = async () => {
    for (const update of updates) {
      await handleApprove(update.id);
    }
  };

  const handleRejectAll = async () => {
    for (const update of updates) {
      await handleReject(update.id);
    }
  };

  const pendingCount = updates.filter(u => u.status === 'pending').length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <Title level={2}>学校信息更新 School Updates</Title>
          <Text type="secondary">
            扫描学校网站获取插班信息，审核后更新数据库
          </Text>
        </div>
        <div className="flex gap-2">
          <Button 
            type="primary" 
            icon={<SyncOutlined />} 
            onClick={handleScan}
            loading={scanning}
            disabled={schools.length === 0}
          >
            {scanning ? '扫描中...' : '开始扫描'}
          </Button>
        </div>
      </div>

      {scanning && (
        <Card>
          <div className="space-y-2">
            <Text>正在扫描: {progress.current} / {progress.total}</Text>
            <Progress 
              percent={Math.round((progress.current / progress.total) * 100)} 
              status="active"
            />
          </div>
        </Card>
      )}

      {pendingCount > 0 && (
        <div className="flex gap-2 mb-4">
          <Button 
            type="primary" 
            icon={<CheckOutlined />} 
            onClick={handleApproveAll}
          >
            批准全部 ({pendingCount})
          </Button>
          <Button 
            icon={<CloseOutlined />} 
            onClick={handleRejectAll}
          >
            拒绝全部
          </Button>
        </div>
      )}

      {updates.length === 0 && !loading && !scanning ? (
        <Card>
          <Empty 
            description={schools.length === 0 ? "暂无学校数据" : "暂无待审核的更新"}
          />
        </Card>
      ) : (
        <div className="grid gap-4">
          {updates.map(update => (
            <UpdateCard
              key={update.id}
              update={update}
              onApprove={handleApprove}
              onReject={handleReject}
              loading={processingId === update.id}
            />
          ))}
        </div>
      )}
    </div>
  );
}
```

### Task 6: Add Route

**Files:**
- Modify: `src/App.tsx`

- [ ] **Step 1: Add import for SchoolUpdates**

Add to imports:
```typescript
import SchoolUpdates from './pages/SchoolUpdates';
```

- [ ] **Step 2: Add route**

Find the routes definition and add:
```typescript
{
  path: '/updates',
  element: <SchoolUpdates />,
},
```

- [ ] **Step 3: Add navigation link**

In the Sidebar or navigation, add:
```typescript
{
  key: '/updates',
  icon: <UpdateIcon />,
  label: <Link to="/updates">学校更新</Link>,
},
```

---

## Testing & Validation

- [ ] **Step 1: Build the project**

Run: `cd /Users/cipher/Documents/02\ Personal/冬冬转校/school-selector && npm run build`

Expected: Build succeeds without errors

- [ ] **Step 2: Test the scraper manually**

The scraper can be tested by running the scan from the UI at `/updates` route

- [ ] **Step 3: Verify News integration**

After approving an update, check that News section shows the activity

---

## Commit

```bash
git add src/types/index.ts src/lib/db.ts src/lib/school-scraper.ts src/components/updates/UpdateCard.tsx src/pages/SchoolUpdates.tsx src/App.tsx
git commit -m "feat: add school transfer information updater agent

- Add SchoolUpdate type for review queue
- Add Playwright scraper service for school websites
- Create SchoolUpdates page for scanning and review
- Add approve/reject workflow with News integration"
```
