# School Application Tracker Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a personal school application tracking system with dashboard, school database browser, and application status management using IndexedDB for storage.

**Architecture:** Single-page React app with dashboard layout. Data stored in IndexedDB. Schools pre-loaded from Excel (pre-parsed to JSON), applications stored in IndexedDB with user updates.

**Tech Stack:** React 19 + Vite, Tailwind CSS, IndexedDB (idb library), React Router v6, shadcn/ui components

---

## File Structure

```
school-selector/
├── src/
│   ├── components/
│   │   ├── layout/
│   │   │   ├── Sidebar.tsx        # Navigation sidebar
│   │   │   └── Header.tsx         # Page header
│   │   ├── dashboard/
│   │   │   ├── StatsCards.tsx     # 4 stat cards
│   │   │   ├── QuickActions.tsx   # Action buttons
│   │   │   └── RecentActivity.tsx # Activity list
│   │   ├── schools/
│   │   │   ├── SchoolFilters.tsx  # Search & filter bar
│   │   │   ├── SchoolTable.tsx    # School list table
│   │   │   ├── SchoolDetail.tsx   # Detail modal
│   │   │   └── SchoolPicker.tsx   # Add to tracking modal
│   │   ├── applications/
│   │   │   ├── StatusTabs.tsx     # Filter tabs
│   │   │   ├── ApplicationCard.tsx # App card component
│   │   │   └── ApplicationEdit.tsx # Edit form modal
│   │   └── ui/                    # shadcn components
│   ├── lib/
│   │   ├── db.ts                  # IndexedDB operations
│   │   └── utils.ts               # Helper functions
│   ├── types/
│   │   └── index.ts               # TypeScript interfaces
│   ├── pages/
│   │   ├── Dashboard.tsx          # Dashboard page
│   │   ├── Schools.tsx            # School database page
│   │   ├── Applications.tsx       # My applications page
│   │   └── Settings.tsx           # Settings page
│   ├── App.tsx                    # Main app with routing
│   └── main.tsx                   # Entry point
├── public/
│   └── data/
│       └── schools.json           # Pre-parsed school data
└── docs/superpowers/plans/
    └── 2025-01-01-school-tracker-plan.md
```

---

## Implementation Sequence

### Chunk 1: Foundation Setup (Files: types/index.ts, lib/db.ts, App.tsx, main.tsx)

### Chunk 2: Layout Components (Files: Sidebar.tsx, Header.tsx, App.tsx update)

### Chunk 3: Data Layer & Utilities (Files: lib/db.ts, lib/utils.ts, schools.json generation)

### Chunk 4: Dashboard Page (Files: Dashboard.tsx, StatsCards.tsx, QuickActions.tsx, RecentActivity.tsx)

### Chunk 5: Schools Database Page (Files: Schools.tsx, SchoolFilters.tsx, SchoolTable.tsx, SchoolDetail.tsx, SchoolPicker.tsx)

### Chunk 6: Applications Page (Files: Applications.tsx, StatusTabs.tsx, ApplicationCard.tsx, ApplicationEdit.tsx)

### Chunk 7: Settings Page (Files: Settings.tsx)

---

## Chunk 1: Foundation Setup

### Task 1: TypeScript Interfaces

**Files:**
- Create: `school-selector/src/types/index.ts`

- [ ] **Step 1: Create types/index.ts**

```typescript
// School Database Type
export interface School {
  id: string;
  name: string;
  type: string;
  band: string;
  tuition: string;
  language: string;
  district: string;
  gender: string;
  network: string;
  instructionMode: string;
  address: string;
  phone: string;
  email: string;
  website: string;
}

// Application Status Enum
export type ApplicationStatus = 
  | '待提交'
  | '已提交'
  | '待考试'
  | '已考试'
  | '面试中'
  | '已录取'
  | '已拒绝'
  | '已退出';

// Application Tracking Type
export interface Application {
  id: string;
  schoolId: string;
  schoolName: string;
  status: ApplicationStatus;
  submitDate: string | null;
  examDate: string | null;
  interviewDate: string | null;
  applicationMethod: string;
  openGrades: string;
  notes: string;
  createdAt: number;
  updatedAt: number;
}

// Filter Options
export interface SchoolFilters {
  search: string;
  band: string[];
  type: string[];
  language: string[];
  district: string[];
  gender: string[];
}

// Dashboard Stats
export interface DashboardStats {
  totalTracked: number;
  pendingSubmission: number;
  upcomingEvents: number;
  completed: number;
  statusBreakdown: Record<ApplicationStatus, number>;
}
```

- [ ] **Step 2: Commit**

```bash
cd school-selector
git add src/types/index.ts
git commit -m "feat: add TypeScript interfaces for School and Application"
```

### Task 2: IndexedDB Setup

**Files:**
- Create: `school-selector/src/lib/db.ts`

- [ ] **Step 1: Create lib/db.ts with IndexedDB operations**

```typescript
import { openDB, DBSchema, IDBPDatabase } from 'idb';
import { School, Application, DashboardStats, ApplicationStatus } from '../types';

interface SchoolTrackerDB extends DBSchema {
  schools: {
    key: string;
    value: School;
    indexes: { 'by-name': string; 'by-band': string; 'by-district': string };
  };
  applications: {
    key: string;
    value: Application;
    indexes: { 'by-school': string; 'by-status': string; 'by-updated': number };
  };
}

const DB_NAME = 'SchoolTrackerDB';
const DB_VERSION = 1;

let dbPromise: Promise<IDBPDatabase<SchoolTrackerDB>> | null = null;

export function getDB(): Promise<IDBPDatabase<SchoolTrackerDB>> {
  if (!dbPromise) {
    dbPromise = openDB<SchoolTrackerDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        // Schools store
        const schoolStore = db.createObjectStore('schools', { keyPath: 'id' });
        schoolStore.createIndex('by-name', 'name');
        schoolStore.createIndex('by-band', 'band');
        schoolStore.createIndex('by-district', 'district');
        
        // Applications store
        const appStore = db.createObjectStore('applications', { keyPath: 'id' });
        appStore.createIndex('by-school', 'schoolId');
        appStore.createIndex('by-status', 'status');
        appStore.createIndex('by-updated', 'updatedAt');
      },
    });
  }
  return dbPromise;
}

// School operations
export async function getAllSchools(): Promise<School[]> {
  const db = await getDB();
  return db.getAll('schools');
}

export async function getSchoolById(id: string): Promise<School | undefined> {
  const db = await getDB();
  return db.get('schools', id);
}

export async function addSchool(school: School): Promise<void> {
  const db = await getDB();
  await db.put('schools', school);
}

export async function addSchools(schools: School[]): Promise<void> {
  const db = await getDB();
  const tx = db.transaction('schools', 'readwrite');
  await Promise.all([
    ...schools.map(school => tx.store.put(school)),
    tx.done
  ]);
}

export async function searchSchools(
  search: string,
  filters: { band?: string[]; type?: string[]; language?: string[]; district?: string[]; gender?: string[] }
): Promise<School[]> {
  const db = await getDB();
  let schools = await db.getAll('schools');
  
  // Filter by search
  if (search) {
    const searchLower = search.toLowerCase();
    schools = schools.filter(s => 
      s.name.toLowerCase().includes(searchLower) ||
      s.district.toLowerCase().includes(searchLower)
    );
  }
  
  // Filter by band
  if (filters.band && filters.band.length > 0) {
    schools = schools.filter(s => filters.band!.includes(s.band));
  }
  
  // Filter by type
  if (filters.type && filters.type.length > 0) {
    schools = schools.filter(s => filters.type!.includes(s.type));
  }
  
  // Filter by language
  if (filters.language && filters.language.length > 0) {
    schools = schools.filter(s => filters.language!.includes(s.instructionMode));
  }
  
  // Filter by district
  if (filters.district && filters.district.length > 0) {
    schools = schools.filter(s => filters.district!.includes(s.district));
  }
  
  // Filter by gender
  if (filters.gender && filters.gender.length > 0) {
    schools = schools.filter(s => filters.gender!.includes(s.gender));
  }
  
  return schools;
}

// Application operations
export async function getAllApplications(): Promise<Application[]> {
  const db = await getDB();
  const apps = await db.getAll('applications');
  return apps.sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function getApplicationById(id: string): Promise<Application | undefined> {
  const db = await getDB();
  return db.get('applications', id);
}

export async function getApplicationBySchoolId(schoolId: string): Promise<Application | undefined> {
  const db = await getDB();
  const apps = await db.getAllFromIndex('applications', 'by-school', schoolId);
  return apps[0];
}

export async function addApplication(application: Application): Promise<void> {
  const db = await getDB();
  await db.put('applications', application);
}

export async function updateApplication(application: Application): Promise<void> {
  const db = await getDB();
  application.updatedAt = Date.now();
  await db.put('applications', application);
}

export async function deleteApplication(id: string): Promise<void> {
  const db = await getDB();
  await db.delete('applications', id);
}

export async function getApplicationsByStatus(status: ApplicationStatus): Promise<Application[]> {
  const db = await getDB();
  return db.getAllFromIndex('applications', 'by-status', status);
}

// Dashboard stats
export async function getDashboardStats(): Promise<DashboardStats> {
  const applications = await getAllApplications();
  const now = Date.now();
  const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
  
  const statusBreakdown: Record<ApplicationStatus, number> = {
    '待提交': 0,
    '已提交': 0,
    '待考试': 0,
    '已考试': 0,
    '面试中': 0,
    '已录取': 0,
    '已拒绝': 0,
    '已退出': 0,
  };
  
  let pendingSubmission = 0;
  let upcomingEvents = 0;
  
  applications.forEach(app => {
    statusBreakdown[app.status]++;
    if (app.status === '待提交') pendingSubmission++;
    
    // Check for upcoming events within 7 days
    const examDate = app.examDate ? new Date(app.examDate).getTime() : 0;
    const interviewDate = app.interviewDate ? new Date(app.interviewDate).getTime() : 0;
    if ((examDate > now && examDate - now < sevenDaysMs) || 
        (interviewDate > now && interviewDate - now < sevenDaysMs)) {
      upcomingEvents++;
    }
  });
  
  const completed = statusBreakdown['已录取'] + statusBreakdown['已拒绝'] + statusBreakdown['已退出'];
  
  return {
    totalTracked: applications.length,
    pendingSubmission,
    upcomingEvents,
    completed,
    statusBreakdown,
  };
}

// Check if database needs initial seed
export async function needsInitialSeed(): Promise<boolean> {
  const db = await getDB();
  const count = await db.count('schools');
  return count === 0;
}

// Clear all data
export async function clearAllData(): Promise<void> {
  const db = await getDB();
  await db.clear('schools');
  await db.clear('applications');
}
```

- [ ] **Step 2: Install idb library**

```bash
cd school-selector
npm install idb
```

- [ ] **Step 3: Commit**

```bash
git add src/lib/db.ts package.json package-lock.json
git commit -m "feat: add IndexedDB operations with idb library"
```

### Task 3: Utility Functions

**Files:**
- Create: `school-selector/src/lib/utils.ts`

- [ ] **Step 1: Create lib/utils.ts**

```typescript
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function generateId(): string {
  return crypto.randomUUID();
}

export function formatDate(dateString: string | null): string {
  if (!dateString) return '-';
  const date = new Date(dateString);
  return date.toLocaleDateString('zh-TW', { 
    year: 'numeric', 
    month: '2-digit', 
    day: '2-digit' 
  });
}

export function formatDateTime(timestamp: number): string {
  const date = new Date(timestamp);
  return date.toLocaleDateString('zh-TW', { 
    year: 'numeric', 
    month: '2-digit', 
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  });
}

export function getStatusColor(status: string): string {
  const colors: Record<string, string> = {
    '待提交': 'bg-yellow-100 text-yellow-800',
    '已提交': 'bg-blue-100 text-blue-800',
    '待考试': 'bg-orange-100 text-orange-800',
    '已考试': 'bg-purple-100 text-purple-800',
    '面试中': 'bg-indigo-100 text-indigo-800',
    '已录取': 'bg-green-100 text-green-800',
    '已拒绝': 'bg-red-100 text-red-800',
    '已退出': 'bg-gray-100 text-gray-800',
  };
  return colors[status] || 'bg-gray-100 text-gray-800';
}

export function getBandColor(band: string): string {
  if (band.startsWith('1')) return 'text-green-600';
  if (band.startsWith('2')) return 'text-blue-600';
  if (band.startsWith('3')) return 'text-orange-600';
  return 'text-gray-600';
}

export const APPLICATION_STATUSES = [
  '待提交',
  '已提交',
  '待考试',
  '已考试',
  '面试中',
  '已录取',
  '已拒绝',
  '已退出',
] as const;

export const BANDS = ['1A', '1B', '1C', '2A', '2B', '2C', '3A', '3B', '3C'];
export const SCHOOL_TYPES = ['資助', '官立', '直資', '私立'];
export const LANGUAGES = ['英文', '中文', '中英並重'];
export const DISTRICTS = [
  '中西區', '灣仔區', '東區', '南區', '油尖旺區', '深水埗區', '九龍城區',
  '黃大仙區', '觀塘區', '北區', '大埔區', '沙田區', '西貢區', '荃灣區',
  '屯門區', '元朗區', '葵青區', '離島區'
];
export const GENDERS = ['男校', '女校', '男女'];
```

- [ ] **Step 2: Commit**

```bash
git add src/lib/utils.ts
git commit -m "feat: add utility functions and constants"
```

### Task 4: Update App.tsx with Routing

**Files:**
- Modify: `school-selector/src/App.tsx`
- Modify: `school-selector/src/main.tsx`

- [ ] **Step 1: Install react-router**

```bash
cd school-selector
npm install react-router-dom
```

- [ ] **Step 2: Update main.tsx**

```typescript
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
```

- [ ] **Step 3: Create App.tsx with routing**

```typescript
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Dashboard from './pages/Dashboard';
import Schools from './pages/Schools';
import Applications from './pages/Applications';
import Settings from './pages/Settings';
import Sidebar from './components/layout/Sidebar';
import './App.css';

function App() {
  return (
    <BrowserRouter>
      <div className="flex min-h-screen bg-gray-50">
        <Sidebar />
        <main className="flex-1 ml-64 p-8">
          <Routes>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/schools" element={<Schools />} />
            <Route path="/applications" element={<Applications />} />
            <Route path="/settings" element={<Settings />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}

export default App;
```

- [ ] **Step 4: Create placeholder pages**

```typescript
// src/pages/Dashboard.tsx
export default function Dashboard() {
  return <div className="text-2xl font-bold">Dashboard</div>;
}

// src/pages/Schools.tsx
export default function Schools() {
  return <div className="text-2xl font-bold">Schools Database</div>;
}

// src/pages/Applications.tsx
export default function Applications() {
  return <div className="text-2xl font-bold">My Applications</div>;
}

// src/pages/Settings.tsx
export default function Settings() {
  return <div className="text-2xl font-bold">Settings</div>;
}
```

- [ ] **Step 5: Commit**

```bash
git add src/App.tsx src/main.tsx src/pages/
git commit -m "feat: set up React Router and basic page structure"
```

---

## Chunk 2: Layout Components

### Task 5: Sidebar Navigation

**Files:**
- Create: `school-selector/src/components/layout/Sidebar.tsx`

- [ ] **Step 1: Create Sidebar.tsx**

```typescript
import { NavLink } from 'react-router-dom';
import { cn } from '../../lib/utils';
import { LayoutDashboard, GraduationCap, ClipboardList, Settings } from 'lucide-react';

const navItems = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/schools', label: 'School Database', icon: GraduationCap },
  { to: '/applications', label: 'My Applications', icon: ClipboardList },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export default function Sidebar() {
  return (
    <aside className="fixed left-0 top-0 h-screen w-64 bg-white border-r border-gray-200 p-4">
      <div className="mb-8">
        <h1 className="text-xl font-bold text-gray-900">School Tracker</h1>
        <p className="text-sm text-gray-500">Application Manager</p>
      </div>
      
      <nav className="space-y-1">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors',
                isActive
                  ? 'bg-blue-50 text-blue-700'
                  : 'text-gray-700 hover:bg-gray-100'
              )
            }
          >
            <item.icon className="w-5 h-5" />
            {item.label}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}
```

- [ ] **Step 2: Update App.css for new layout**

```css
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
}

/* Remove old demo styles */
.hero, .counter, .ticks, #docs, #social, #spacer { display: none !important; }
#center { display: none !important; }
```

- [ ] **Step 3: Commit**

```bash
git add src/components/layout/Sidebar.tsx src/App.css
git commit -m "feat: add sidebar navigation component"
```

---

## Chunk 3: Data Layer & Schools JSON

### Task 6: Generate Schools JSON from Excel

**Files:**
- Create: `school-selector/public/data/schools.json`

- [ ] **Step 1: Parse All Schools sheet to JSON**

```bash
cd "/Users/cipher/Documents/02 Personal/冬冬转校"
python3 -m xlsx2csv -n "All Schools" "许佑铭选校方案-Master List.xlsx" > /tmp/all_schools.csv

# Convert CSV to JSON (simplified approach)
python3 << 'PYTHON'
import csv
import json

with open('/tmp/all_schools.csv', 'r', encoding='utf-8') as f:
    reader = csv.DictReader(f)
    rows = list(reader)

# Clean and format data
schools = []
for row in rows:
    # Use school name as ID if no school number
    school_id = row.get('School Number', '') or row.get('Name', '')
    if not school_id:
        continue
    
    school = {
        'id': str(school_id).strip(),
        'name': row.get('Name', '').strip(),
        'type': row.get('Type', '').strip(),
        'band': row.get('Group', '').strip(),
        'tuition': row.get('Tuition', '').strip(),
        'language': row.get('Teaching_Language', '').strip(),
        'district': row.get('Network', '').strip(),
        'gender': row.get('Gender', '').strip(),
        'network': row.get('Network', '').strip(),
        'instructionMode': row.get('Instruction_Mode', '').strip(),
        'address': row.get('Address', '').strip(),
        'phone': row.get('Phone', '').strip(),
        'email': row.get('Email', '').strip(),
        'website': row.get('Official Site', '').strip(),
    }
    schools.append(school)

# Save to JSON
with open('school-selector/public/data/schools.json', 'w', encoding='utf-8') as f:
    json.dump(schools, f, ensure_ascii=False, indent=2)

print(f"Generated {len(schools)} schools")
PYTHON
```

- [ ] **Step 2: Create data directory and verify**

```bash
mkdir -p school-selector/public/data
ls -la school-selector/public/data/
```

- [ ] **Step 3: Add db seed function**

- [ ] **Step 4: Update lib/db.ts to add seed function**

```typescript
// Add to db.ts
import schoolsData from '../data/schools.json';

export async function seedSchoolsIfNeeded(): Promise<void> {
  const db = await getDB();
  const count = await db.count('schools');
  
  if (count === 0) {
    const schools = schoolsData as School[];
    const tx = db.transaction('schools', 'readwrite');
    await Promise.all([
      ...schools.map(school => tx.store.put(school)),
      tx.done
    ]);
    console.log(`Seeded ${schools.length} schools`);
  }
}
```

- [ ] **Step 5: Call seed on app start**

```typescript
// In Dashboard.tsx or App.tsx useEffect
import { seedSchoolsIfNeeded } from '../lib/db';

useEffect(() => {
  seedSchoolsIfNeeded();
}, []);
```

- [ ] **Step 6: Update tsconfig to allow JSON import**

```json
// tsconfig.app.json - add compilerOptions
{
  "compilerOptions": {
    "resolveJsonModule": true,
    "esModuleInterop": true
  }
}
```

- [ ] **Step 7: Commit**

```bash
git add public/data/schools.json src/lib/db.ts tsconfig.app.json
git commit -m "feat: add school data JSON and seed function"
```

---

## Chunk 4: Dashboard Page

### Task 7: Dashboard Page Implementation

**Files:**
- Modify: `school-selector/src/pages/Dashboard.tsx`
- Create: `school-selector/src/components/dashboard/StatsCards.tsx`
- Create: `school-selector/src/components/dashboard/QuickActions.tsx`
- Create: `school-selector/src/components/dashboard/RecentActivity.tsx`

- [ ] **Step 1: Create StatsCards component**

```typescript
import { DashboardStats } from '../../types';
import { GraduationCap, Clock, Calendar, CheckCircle } from 'lucide-react';

interface StatsCardsProps {
  stats: DashboardStats;
  loading: boolean;
}

export default function StatsCards({ stats, loading }: StatsCardsProps) {
  const cards = [
    {
      title: 'Total Tracked',
      value: stats.totalTracked,
      icon: GraduationCap,
      color: 'bg-blue-500',
    },
    {
      title: 'Pending Submission',
      value: stats.pendingSubmission,
      icon: Clock,
      color: 'bg-yellow-500',
    },
    {
      title: 'Upcoming Events',
      value: stats.upcomingEvents,
      icon: Calendar,
      color: 'bg-orange-500',
    },
    {
      title: 'Completed',
      value: stats.completed,
      icon: CheckCircle,
      color: 'bg-green-500',
    },
  ];

  if (loading) {
    return (
      <div className="grid grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-24 bg-gray-100 rounded-lg animate-pulse" />
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-4 gap-4">
      {cards.map((card) => (
        <div
          key={card.title}
          className="bg-white rounded-lg shadow-sm border border-gray-200 p-4"
        >
          <div className="flex items-center gap-3">
            <div className={`${card.color} p-2 rounded-lg`}>
              <card.icon className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="text-sm text-gray-500">{card.title}</p>
              <p className="text-2xl font-bold">{card.value}</p>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
```

- [ ] **Step 2: Create QuickActions component**

```typescript
import { Plus, Upload, Download } from 'lucide-react';

interface QuickActionsProps {
  onAddSchool: () => void;
  onImport: () => void;
  onExport: () => void;
}

export default function QuickActions({ onAddSchool, onImport, onExport }: QuickActionsProps) {
  return (
    <div className="flex gap-3">
      <button
        onClick={onAddSchool}
        className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
      >
        <Plus className="w-4 h-4" />
        Add School
      </button>
      <button
        onClick={onImport}
        className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
      >
        <Upload className="w-4 h-4" />
        Import
      </button>
      <button
        onClick={onExport}
        className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
      >
        <Download className="w-4 h-4" />
        Export
      </button>
    </div>
  );
}
```

- [ ] **Step 3: Create RecentActivity component**

```typescript
import { Application } from '../../types';
import { formatDateTime } from '../../lib/utils';

interface RecentActivityProps {
  applications: Application[];
}

export default function RecentActivity({ applications }: RecentActivityProps) {
  const recent = applications.slice(0, 10);

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200">
      <div className="p-4 border-b border-gray-200">
        <h2 className="text-lg font-semibold">Recent Activity</h2>
      </div>
      <div className="divide-y divide-gray-100">
        {recent.length === 0 ? (
          <p className="p-4 text-gray-500 text-center">No recent activity</p>
        ) : (
          recent.map((app) => (
            <div key={app.id} className="p-4 flex items-center justify-between">
              <div>
                <p className="font-medium">{app.schoolName}</p>
                <p className="text-sm text-gray-500">
                  Status: {app.status}
                </p>
              </div>
              <p className="text-sm text-gray-400">
                {formatDateTime(app.updatedAt)}
              </p>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Create full Dashboard page**

```typescript
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import StatsCards from '../components/dashboard/StatsCards';
import QuickActions from '../components/dashboard/QuickActions';
import RecentActivity from '../components/dashboard/RecentActivity';
import { getDashboardStats, getAllApplications, seedSchoolsIfNeeded } from '../lib/db';
import { DashboardStats, Application } from '../types';

export default function Dashboard() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats>({
    totalTracked: 0,
    pendingSubmission: 0,
    upcomingEvents: 0,
    completed: 0,
    statusBreakdown: {},
  });
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      await seedSchoolsIfNeeded();
      const [statsData, apps] = await Promise.all([
        getDashboardStats(),
        getAllApplications(),
      ]);
      setStats(statsData);
      setApplications(apps);
      setLoading(false);
    }
    loadData();
  }, []);

  const handleAddSchool = () => navigate('/schools');
  const handleImport = () => alert('Import functionality coming soon');
  const handleExport = () => {
    const data = JSON.stringify(applications, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'applications.json';
    a.click();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <QuickActions
          onAddSchool={handleAddSchool}
          onImport={handleImport}
          onExport={handleExport}
        />
      </div>

      <StatsCards stats={stats} loading={loading} />

      <div className="grid grid-cols-2 gap-6">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <h2 className="text-lg font-semibold mb-4">Status Breakdown</h2>
          {loading ? (
            <div className="h-48 bg-gray-100 rounded animate-pulse" />
          ) : (
            <div className="space-y-2">
              {Object.entries(stats.statusBreakdown).map(([status, count]) => (
                <div key={status} className="flex items-center gap-2">
                  <div className="w-24 text-sm text-gray-600">{status}</div>
                  <div className="flex-1 h-2 bg-gray-100 rounded overflow-hidden">
                    <div
                      className="h-full bg-blue-500"
                      style={{ width: `${(count / stats.totalTracked) * 100 || 0}%` }}
                    />
                  </div>
                  <div className="w-8 text-sm text-gray-600">{count}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        <RecentActivity applications={applications} />
      </div>
    </div>
  );
}
```

- [ ] **Step 5: Commit**

```bash
git add src/pages/Dashboard.tsx src/components/dashboard/
git commit -m "feat: implement dashboard page with stats and quick actions"
```

---

## Chunk 5: Schools Database Page

### Task 8: Schools Database Implementation

**Files:**
- Modify: `school-selector/src/pages/Schools.tsx`
- Create: `school-selector/src/components/schools/SchoolFilters.tsx`
- Create: `school-selector/src/components/schools/SchoolTable.tsx`
- Create: `school-selector/src/components/schools/SchoolDetail.tsx`
- Create: `school-selector/src/components/schools/SchoolPicker.tsx`

- [ ] **Step 1: Create SchoolFilters component**

```typescript
import { useState } from 'react';
import { BANDS, SCHOOL_TYPES, LANGUAGES, DISTRICTS, GENDERS } from '../../lib/utils';
import { Search } from 'lucide-react';

interface SchoolFiltersProps {
  filters: {
    search: string;
    band: string[];
    type: string[];
    language: string[];
    district: string[];
    gender: string[];
  };
  onChange: (filters: any) => void;
}

export default function SchoolFilters({ filters, onChange }: SchoolFiltersProps) {
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onChange({ ...filters, search: e.target.value });
  };

  const toggleFilter = (key: string, value: string) => {
    const current = filters[key as keyof typeof filters] as string[];
    const updated = current.includes(value)
      ? current.filter(v => v !== value)
      : [...current, value];
    onChange({ ...filters, [key]: updated });
  };

  const clearFilters = () => {
    onChange({
      search: '',
      band: [],
      type: [],
      language: [],
      district: [],
      gender: [],
    });
  };

  return (
    <div className="space-y-4">
      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
        <input
          type="text"
          placeholder="Search schools..."
          value={filters.search}
          onChange={handleSearchChange}
          className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
      </div>

      {/* Filter pills */}
      <div className="flex flex-wrap gap-2">
        <select
          className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm"
          onChange={(e) => toggleFilter('band', e.target.value)}
          value=""
        >
          <option value="">All Bands</option>
          {BANDS.map(b => <option key={b} value={b}>{b}</option>)}
        </select>

        <select
          className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm"
          onChange={(e) => toggleFilter('type', e.target.value)}
          value=""
        >
          <option value="">All Types</option>
          {SCHOOL_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
        </select>

        <select
          className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm"
          onChange={(e) => toggleFilter('language', e.target.value)}
          value=""
        >
          <option value="">All Languages</option>
          {LANGUAGES.map(l => <option key={l} value={l}>{l}</option>)}
        </select>

        <select
          className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm"
          onChange={(e) => toggleFilter('district', e.target.value)}
          value=""
        >
          <option value="">All Districts</option>
          {DISTRICTS.map(d => <option key={d} value={d}>{d}</option>)}
        </select>

        <select
          className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm"
          onChange={(e) => toggleFilter('gender', e.target.value)}
          value=""
        >
          <option value="">All Genders</option>
          {GENDERS.map(g => <option key={g} value={g}>{g}</option>)}
        </select>

        <button
          onClick={clearFilters}
          className="px-3 py-1.5 text-sm text-gray-600 hover:text-gray-900"
        >
          Clear
        </button>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Create SchoolTable component**

```typescript
import { School } from '../../types';
import { getBandColor } from '../../lib/utils';

interface SchoolTableProps {
  schools: School[];
  onSelect: (school: School) => void;
  loading: boolean;
}

export default function SchoolTable({ schools, onSelect, loading }: SchoolTableProps) {
  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="h-96 bg-gray-100 animate-pulse" />
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
      <table className="w-full">
        <thead className="bg-gray-50 border-b border-gray-200">
          <tr>
            <th className="px-4 py-3 text-left text-sm font-medium text-gray-500">School Name</th>
            <th className="px-4 py-3 text-left text-sm font-medium text-gray-500">Band</th>
            <th className="px-4 py-3 text-left text-sm font-medium text-gray-500">Type</th>
            <th className="px-4 py-3 text-left text-sm font-medium text-gray-500">Language</th>
            <th className="px-4 py-3 text-left text-sm font-medium text-gray-500">District</th>
            <th className="px-4 py-3 text-left text-sm font-medium text-gray-500">Gender</th>
            <th className="px-4 py-3"></th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {schools.length === 0 ? (
            <tr>
              <td colSpan={7} className="px-4 py-8 text-center text-gray-500">
                No schools found
              </td>
            </tr>
          ) : (
            schools.map((school) => (
              <tr
                key={school.id}
                className="hover:bg-gray-50 cursor-pointer"
                onClick={() => onSelect(school)}
              >
                <td className="px-4 py-3 font-medium">{school.name}</td>
                <td className={`px-4 py-3 font-medium ${getBandColor(school.band)}`}>
                  {school.band}
                </td>
                <td className="px-4 py-3 text-gray-600">{school.type}</td>
                <td className="px-4 py-3 text-gray-600">{school.instructionMode}</td>
                <td className="px-4 py-3 text-gray-600">{school.district}</td>
                <td className="px-4 py-3 text-gray-600">{school.gender}</td>
                <td className="px-4 py-3">
                  <button className="text-blue-600 hover:text-blue-800 text-sm font-medium">
                    View
                  </button>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
```

- [ ] **Step 3: Create SchoolDetail modal**

```typescript
import { School } from '../../types';
import { X } from 'lucide-react';

interface SchoolDetailProps {
  school: School;
  onClose: () => void;
  onAddToTracking: () => void;
}

export default function SchoolDetail({ school, onClose, onAddToTracking }: SchoolDetailProps) {
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-4 border-b">
          <h2 className="text-xl font-bold">{school.name}</h2>
          <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm text-gray-500">Band</label>
              <p className="font-medium">{school.band}</p>
            </div>
            <div>
              <label className="text-sm text-gray-500">Type</label>
              <p className="font-medium">{school.type}</p>
            </div>
            <div>
              <label className="text-sm text-gray-500">Language</label>
              <p className="font-medium">{school.instructionMode}</p>
            </div>
            <div>
              <label className="text-sm text-gray-500">District</label>
              <p className="font-medium">{school.district}</p>
            </div>
            <div>
              <label className="text-sm text-gray-500">Gender</label>
              <p className="font-medium">{school.gender}</p>
            </div>
            <div>
              <label className="text-sm text-gray-500">Tuition</label>
              <p className="font-medium">{school.tuition || 'N/A'}</p>
            </div>
          </div>

          {school.address && (
            <div>
              <label className="text-sm text-gray-500">Address</label>
              <p className="font-medium">{school.address}</p>
            </div>
          )}

          {school.phone && (
            <div>
              <label className="text-sm text-gray-500">Phone</label>
              <p className="font-medium">{school.phone}</p>
            </div>
          )}

          {school.email && (
            <div>
              <label className="text-sm text-gray-500">Email</label>
              <p className="font-medium">{school.email}</p>
            </div>
          )}

          {school.website && (
            <div>
              <label className="text-sm text-gray-500">Website</label>
              <a
                href={school.website}
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-600 hover:underline"
              >
                {school.website}
              </a>
            </div>
          )}
        </div>

        <div className="p-4 border-t flex justify-end gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
          >
            Close
          </button>
          <button
            onClick={onAddToTracking}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Add to Tracking
          </button>
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Create Schools page**

```typescript
import { useState, useEffect } from 'react';
import SchoolFilters from '../components/schools/SchoolFilters';
import SchoolTable from '../components/schools/SchoolTable';
import SchoolDetail from '../components/schools/SchoolDetail';
import { getAllSchools, searchSchools, addApplication, getApplicationBySchoolId } from '../lib/db';
import { School, Application } from '../types';
import { generateId } from '../lib/utils';

export default function Schools() {
  const [schools, setSchools] = useState<School[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedSchool, setSelectedSchool] = useState<School | null>(null);
  const [filters, setFilters] = useState({
    search: '',
    band: [] as string[],
    type: [] as string[],
    language: [] as string[],
    district: [] as string[],
    gender: [] as string[],
  });

  useEffect(() => {
    loadSchools();
  }, [filters]);

  async function loadSchools() {
    setLoading(true);
    if (filters.search || filters.band.length || filters.type.length || 
        filters.language.length || filters.district.length || filters.gender.length) {
      const results = await searchSchools(filters.search, filters);
      setSchools(results);
    } else {
      const all = await getAllSchools();
      setSchools(all);
    }
    setLoading(false);
  }

  async function handleAddToTracking(school: School) {
    // Check if already tracking
    const existing = await getApplicationBySchoolId(school.id);
    if (existing) {
      alert('This school is already in your tracking list!');
      return;
    }

    const newApp: Application = {
      id: generateId(),
      schoolId: school.id,
      schoolName: school.name,
      status: '待提交',
      submitDate: null,
      examDate: null,
      interviewDate: null,
      applicationMethod: '',
      openGrades: '',
      notes: '',
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    await addApplication(newApp);
    setSelectedSchool(null);
    alert('School added to tracking!');
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">School Database</h1>
        <p className="text-gray-500">{schools.length} schools</p>
      </div>

      <SchoolFilters filters={filters} onChange={setFilters} />

      <SchoolTable
        schools={schools}
        onSelect={setSelectedSchool}
        loading={loading}
      />

      {selectedSchool && (
        <SchoolDetail
          school={selectedSchool}
          onClose={() => setSelectedSchool(null)}
          onAddToTracking={() => handleAddToTracking(selectedSchool)}
        />
      )}
    </div>
  );
}
```

- [ ] **Step 5: Commit**

```bash
git add src/pages/Schools.tsx src/components/schools/
git commit -m "feat: implement schools database page with search and filters"
```

---

## Chunk 6: Applications Page

### Task 9: Applications Page Implementation

**Files:**
- Modify: `school-selector/src/pages/Applications.tsx`
- Create: `school-selector/src/components/applications/StatusTabs.tsx`
- Create: `school-selector/src/components/applications/ApplicationCard.tsx`
- Create: `school-selector/src/components/applications/ApplicationEdit.tsx`

- [ ] **Step 1: Create StatusTabs component**

```typescript
import { cn } from '../../lib/utils';
import { APPLICATION_STATUSES } from '../../lib/utils';

interface StatusTabsProps {
  activeStatus: string;
  onChange: (status: string) => void;
  counts: Record<string, number>;
}

export default function StatusTabs({ activeStatus, onChange, counts }: StatusTabsProps) {
  const tabs = ['All', ...APPLICATION_STATUSES];

  return (
    <div className="flex gap-2 overflow-x-auto pb-2">
      {tabs.map((tab) => {
        const status = tab === 'All' ? '' : tab;
        const count = tab === 'All' 
          ? Object.values(counts).reduce((a, b) => a + b, 0)
          : counts[tab] || 0;
        
        return (
          <button
            key={tab}
            onClick={() => onChange(status)}
            className={cn(
              'px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors',
              activeStatus === status
                ? 'bg-blue-600 text-white'
                : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50'
            )}
          >
            {tab} ({count})
          </button>
        );
      })}
    </div>
  );
}
```

- [ ] **Step 2: Create ApplicationCard component**

```typescript
import { Application } from '../../types';
import { getStatusColor, formatDate } from '../../lib/utils';
import { Pencil, Trash2 } from 'lucide-react';

interface ApplicationCardProps {
  application: Application;
  onEdit: () => void;
  onDelete: () => void;
}

export default function ApplicationCard({ application, onEdit, onDelete }: ApplicationCardProps) {
  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <h3 className="font-semibold text-lg">{application.schoolName}</h3>
          <span className={`inline-block px-2 py-1 rounded text-xs font-medium ${getStatusColor(application.status)}`}>
            {application.status}
          </span>
        </div>
        <div className="flex gap-2">
          <button
            onClick={onEdit}
            className="p-2 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded"
          >
            <Pencil className="w-4 h-4" />
          </button>
          <button
            onClick={onDelete}
            className="p-2 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-4 text-sm">
        <div>
          <span className="text-gray-500">Submit Date</span>
          <p className="font-medium">{formatDate(application.submitDate)}</p>
        </div>
        <div>
          <span className="text-gray-500">Exam Date</span>
          <p className="font-medium">{formatDate(application.examDate)}</p>
        </div>
        <div>
          <span className="text-gray-500">Interview Date</span>
          <p className="font-medium">{formatDate(application.interviewDate)}</p>
        </div>
      </div>

      {application.notes && (
        <div className="mt-3 pt-3 border-t">
          <p className="text-sm text-gray-500">Notes:</p>
          <p className="text-sm">{application.notes}</p>
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 3: Create ApplicationEdit modal**

```typescript
import { useState } from 'react';
import { Application, ApplicationStatus } from '../../types';
import { APPLICATION_STATUSES, formatDate } from '../../lib/utils';
import { X } from 'lucide-react';

interface ApplicationEditProps {
  application: Application;
  onSave: (application: Application) => void;
  onClose: () => void;
}

export default function ApplicationEdit({ application, onSave, onClose }: ApplicationEditProps) {
  const [app, setApp] = useState(application);

  const handleChange = (field: keyof Application, value: any) => {
    setApp({ ...app, [field]: value });
  };

  const handleSave = () => {
    onSave(app);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-lg">
        <div className="flex items-center justify-between p-4 border-b">
          <h2 className="text-xl font-bold">Edit Application</h2>
          <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
            <select
              value={app.status}
              onChange={(e) => handleChange('status', e.target.value as ApplicationStatus)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg"
            >
              {APPLICATION_STATUSES.map((status) => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Submit Date</label>
              <input
                type="date"
                value={app.submitDate || ''}
                onChange={(e) => handleChange('submitDate', e.target.value || null)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Exam Date</label>
              <input
                type="date"
                value={app.examDate || ''}
                onChange={(e) => handleChange('examDate', e.target.value || null)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Interview Date</label>
              <input
                type="date"
                value={app.interviewDate || ''}
                onChange={(e) => handleChange('interviewDate', e.target.value || null)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Application Method</label>
            <input
              type="text"
              value={app.applicationMethod}
              onChange={(e) => handleChange('applicationMethod', e.target.value)}
              placeholder="e.g., 可线上, 需到校"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Open Grades</label>
            <input
              type="text"
              value={app.openGrades}
              onChange={(e) => handleChange('openGrades', e.target.value)}
              placeholder="e.g., F2, F3, F4"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
            <textarea
              value={app.notes}
              onChange={(e) => handleChange('notes', e.target.value)}
              rows={4}
              placeholder="Add your notes here..."
              className="w-full px-3 py-2 border border-gray-300 rounded-lg resize-none"
            />
          </div>
        </div>

        <div className="p-4 border-t flex justify-end gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Save Changes
          </button>
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Create Applications page**

```typescript
import { useState, useEffect } from 'react';
import StatusTabs from '../components/applications/StatusTabs';
import ApplicationCard from '../components/applications/ApplicationCard';
import ApplicationEdit from '../components/applications/ApplicationEdit';
import { getAllApplications, updateApplication, deleteApplication } from '../lib/db';
import { Application, ApplicationStatus, DashboardStats } from '../types';
import { APPLICATION_STATUSES } from '../lib/utils';

export default function Applications() {
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeStatus, setActiveStatus] = useState('');
  const [editingApp, setEditingApp] = useState<Application | null>(null);

  useEffect(() => {
    loadApplications();
  }, []);

  async function loadApplications() {
    setLoading(true);
    const apps = await getAllApplications();
    setApplications(apps);
    setLoading(false);
  }

  const filteredApps = activeStatus
    ? applications.filter((app) => app.status === activeStatus)
    : applications;

  const statusCounts = APPLICATION_STATUSES.reduce((acc, status) => {
    acc[status] = applications.filter((app) => app.status === status).length;
    return acc;
  }, {} as Record<string, number>);

  async function handleSave(updatedApp: Application) {
    await updateApplication(updatedApp);
    await loadApplications();
  }

  async function handleDelete(id: string) {
    if (confirm('Are you sure you want to remove this school from tracking?')) {
      await deleteApplication(id);
      await loadApplications();
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">My Applications</h1>
        <p className="text-gray-500">{filteredApps.length} applications</p>
      </div>

      <StatusTabs
        activeStatus={activeStatus}
        onChange={setActiveStatus}
        counts={statusCounts}
      />

      {loading ? (
        <div className="grid grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-48 bg-gray-100 rounded-lg animate-pulse" />
          ))}
        </div>
      ) : filteredApps.length === 0 ? (
        <div className="text-center py-12 text-gray-500">
          <p>No applications found</p>
          <p className="text-sm">Go to School Database to add schools to track</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4">
          {filteredApps.map((app) => (
            <ApplicationCard
              key={app.id}
              application={app}
              onEdit={() => setEditingApp(app)}
              onDelete={() => handleDelete(app.id)}
            />
          ))}
        </div>
      )}

      {editingApp && (
        <ApplicationEdit
          application={editingApp}
          onSave={handleSave}
          onClose={() => setEditingApp(null)}
        />
      )}
    </div>
  );
}
```

- [ ] **Step 5: Commit**

```bash
git add src/pages/Applications.tsx src/components/applications/
git commit -m "feat: implement applications tracking page"
```

---

## Chunk 7: Settings Page

### Task 10: Settings Page

**Files:**
- Modify: `school-selector/src/pages/Settings.tsx`

- [ ] **Step 1: Create Settings page**

```typescript
import { useState } from 'react';
import { clearAllData, getAllSchools, getAllApplications } from '../lib/db';
import { Trash2, Download, Upload } from 'lucide-react';

export default function Settings() {
  const [message, setMessage] = useState('');

  const handleExport = async () => {
    const [schools, applications] = await Promise.all([
      getAllSchools(),
      getAllApplications(),
    ]);

    const data = { schools, applications, exportedAt: new Date().toISOString() };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `school-tracker-backup-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    setMessage('Data exported successfully!');
    setTimeout(() => setMessage(''), 3000);
  };

  const handleClearData = async () => {
    if (confirm('Are you sure you want to clear ALL data? This cannot be undone.')) {
      await clearAllData();
      setMessage('All data cleared. Refresh the page to re-seed schools.');
      setTimeout(() => setMessage(''), 5000);
    }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <h1 className="text-2xl font-bold">Settings</h1>

      {message && (
        <div className="p-4 bg-green-50 text-green-700 rounded-lg">
          {message}
        </div>
      )}

      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 space-y-6">
        <div>
          <h2 className="text-lg font-semibold mb-2">Data Management</h2>
          <p className="text-sm text-gray-500 mb-4">
            Export your data for backup or clear all application data.
          </p>

          <div className="flex gap-3">
            <button
              onClick={handleExport}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              <Download className="w-4 h-4" />
              Export All Data
            </button>

            <button
              onClick={handleClearData}
              className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
            >
              <Trash2 className="w-4 h-4" />
              Clear All Data
            </button>
          </div>
        </div>

        <div className="pt-6 border-t">
          <h2 className="text-lg font-semibold mb-2">About</h2>
          <p className="text-sm text-gray-500">
            School Application Tracker v1.0.0<br />
            Data stored locally in your browser using IndexedDB
          </p>
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add src/pages/Settings.tsx
git commit -m "feat: implement settings page with data export/import"
```

---

## Final: Build and Test

### Task 11: Build and Verify

- [ ] **Step 1: Run TypeScript check**

```bash
cd school-selector
npm run build
```

- [ ] **Step 2: Fix any build errors**

- [ ] **Step 3: Test in browser**

```bash
npm run dev
```

- [ ] **Step 4: Final commit**

```bash
git add .
git commit -m "feat: complete school application tracker system"
```

---

## Plan Complete

**Plan saved to:** `school-selector/docs/superpowers/plans/2025-01-01-school-tracker-plan.md`

**Ready to execute?**

I'll use **superpowers:subagent-driven-development** to implement this plan with proper task tracking and code review.