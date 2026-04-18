# School Application Tracker - Specification & Implementation Plan

## Project Overview

**Project Name:** School Application Tracker  
**Purpose:** Personal tracking system for managing school applications  
**Target User:** Individual (personal use)  
**Data Storage:** IndexedDB (browser-based)  
**UI Style:** Dashboard with drill-down capability

---

## 1. Data Model

### 1.1 School Database (from All Schools sheet)

| Field | Type | Description |
|-------|------|-------------|
| id | string | Unique identifier (School Number) |
| name | string | School name (Traditional Chinese) |
| type | string | 資助/官立/直資/私立 |
| band | string | Band ranking (1A, 1B, 2C, etc.) |
| tuition | string | Annual tuition fee |
| language | string | 英文/中文/中英並重 |
| district | string | School district |
| gender | string | 男校/女校/男女 |
| network | string | School network |
| instructionMode | string | 英中/中中 |
| address | string | School address |
| phone | string | Contact phone |
| email | string | Contact email |
| website | string | School website |

### 1.2 Application Tracking (from 初选秋季学校池 sheet)

| Field | Type | Description |
|-------|------|-------------|
| id | string | Auto-generated UUID |
| schoolId | string | Link to School Database |
| status | enum | 待提交/已提交/待考试/已考试/面试中/已录取/已拒绝/已退出 |
| submitDate | string | Date application submitted |
| examDate | string | Date of entrance exam |
| interviewDate | string | Date of interview |
| applicationMethod | string | 可线上/可邮件/需到校/可邮寄/需电联 |
| openGrades | string | F1, F2, F3, etc. |
| notes | string | User custom notes |
| createdAt | timestamp | Record creation time |
| updatedAt | timestamp | Last update time |

---

## 2. UI/UX Specification

### 2.1 Layout Structure

**Main Layout:**
- Fixed sidebar (240px) with navigation
- Main content area with header
- Responsive: sidebar collapses to hamburger on mobile (<768px)

**Pages:**
1. Dashboard (default)
2. All Schools Database
3. My Applications
4. Settings

### 2.2 Dashboard Page

**Stats Cards Row (4 cards):**
- Total Tracked Schools (count)
- Pending Submissions (status=待提交)
- Upcoming Events (exam/interview within 7 days)
- Completed (已录取/已拒绝/已退出)

**Quick Actions:**
- Add New School button
- Import from Excel button
- Export Data button

**Recent Activity List:**
- Last 10 updates with timestamp

**School Status Breakdown:**
- Simple bar or pie chart showing status distribution

### 2.3 School Database Page

**Search & Filter Bar:**
- Text search (name, district)
- Filter by: Band, Type, Language, District, Gender

**School List (Table):**
- Columns: Name, Band, Type, Language, District, Gender
- Row click → School Detail Modal

### 2.4 My Applications Page

**Filter Tabs:**
- All / 待提交 / 已提交 / 待考试 / 面试中 / 已录取 / 已拒绝

**Application Cards:**
- School name + status badge
- Key dates (submit, exam, interview)
- Quick actions: Edit, Remove

**Add School Button:**
- Opens school picker modal (searchable list from database)

### 2.5 School Detail Modal / Edit Page

**Sections:**
1. School Info (read-only from database)
2. Application Status (editable dropdown)
3. Dates (submit, exam, interview - date pickers)
4. Application Method (auto-filled, editable)
5. Notes (textarea, auto-save)

---

## 3. Technical Implementation

### 3.1 Tech Stack

- **Framework:** React 19 + Vite
- **Styling:** Tailwind CSS + shadcn/ui components
- **Storage:** IndexedDB (via idb library)
- **Excel Parsing:** xlsx2csv + custom parser
- **State Management:** React useState + useReducer
- **Routing:** React Router v6

### 3.2 Project Structure

```
school-selector/
├── src/
│   ├── components/
│   │   ├── ui/           # shadcn components
│   │   ├── dashboard/    # Dashboard specific components
│   │   ├── schools/      # School list/detail components
│   │   ├── tracking/     # Application tracking components
│   │   └── layout/       # Sidebar, Header, etc.
│   ├── lib/
│   │   ├── db.ts         # IndexedDB setup & operations
│   │   ├── excel.ts      # Excel parsing utilities
│   │   └── utils.ts      # Helper functions
│   ├── types/
│   │   └── index.ts      # TypeScript interfaces
│   ├── data/
│   │   └── seeds/        # Initial data (if needed)
│   ├── pages/
│   │   ├── Dashboard.tsx
│   │   ├── Schools.tsx
│   │   ├── Applications.tsx
│   │   └── Settings.tsx
│   ├── App.tsx
│   └── main.tsx
├── public/
└── docs/
    └── school-application-tracker.md
```

### 3.3 IndexedDB Schema

**Database: SchoolTrackerDB**

| Store | Key | Indexes |
|-------|-----|---------|
| schools | id (School Number) | name, band, district |
| applications | id (UUID) | schoolId, status, updatedAt |

---

## 4. Implementation Plan

### Phase 1: Foundation (Day 1)
- [ ] Set up React Router and layout components
- [ ] Configure IndexedDB with idb library
- [ ] Create TypeScript interfaces
- [ ] Build basic sidebar navigation

### Phase 2: Data Layer (Day 2)
- [ ] Implement Excel parsing for All Schools
- [ ] Build IndexedDB operations (CRUD for schools)
- [ ] Build IndexedDB operations (CRUD for applications)
- [ ] Create data seeding from Excel

### Phase 3: Dashboard (Day 3)
- [ ] Build StatsCards component
- [ ] Implement dashboard statistics logic
- [ ] Add Quick Actions buttons
- [ ] Create recent activity list

### Phase 4: School Database Page (Day 4)
- [ ] Build search & filter components
- [ ] Create school list table
- [ ] Implement School Detail Modal
- [ ] Add "Add to Tracking" functionality

### Phase 5: Applications Page (Day 5)
- [ ] Build filter tabs
- [ ] Create application cards
- [ ] Implement status editing
- [ ] Add date pickers for dates

### Phase 6: Polish (Day 6)
- [ ] Add form validation
- [ ] Implement auto-save
- [ ] Add export/import functionality
- [ ] Responsive design adjustments
- [ ] Bug fixing and testing

---

## 5. Acceptance Criteria

1. ✅ User can view all schools from All Schools sheet in database
2. ✅ User can search and filter schools by band, district, type, language
3. ✅ User can add schools to their tracking list
4. ✅ User can mark application status (待提交→已提交→待考试→ etc.)
5. ✅ User can add/edit notes for each application
6. ✅ User can view dashboard with accurate statistics
7. ✅ Data persists in IndexedDB across sessions
8. ✅ UI is responsive and works on mobile

---

## 6. Future Enhancements (Out of Scope)

- Cloud sync / multi-device support
- Reminder notifications
- Document upload (PDF submissions)
- Multi-user support
- Analytics and insights
