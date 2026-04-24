# School Transfer Information Updater Agent - Design Spec

## 1. Overview

An automated agent that scrapes school websites using Playwright to find transfer student admission information, updates the database with a hybrid auto-save/manual-review approach, and logs changes to the News section.

## 2. Core Architecture

```
┌─────────────────────────────────────────────────────────┐
│           School Transfer Updater Agent                 │
├─────────────────────────────────────────────────────────┤
│  1. Load all schools from database                      │
│  2. For each school:                                    │
│     ├─ Visit school website                             │
│     ├─ Search for admission/入学 links                  │
│     ├─ Navigate to admission page                       │
│     ├─ Extract transfer info                            │
│     ├─ Determine openStatus (已开放/暂未开放/需检查)    │
│     ├─ Extract transfer instructions                    │
│     └─ Add to pending review list                       │
│  3. Display review list in UI                           │
│  4. User can approve/reject each change                 │
│  5. On approval: save to DB + add News item             │
└─────────────────────────────────────────────────────────┘
```

## 3. Data Models

### 3.1 SchoolUpdate Type (new)
```typescript
interface SchoolUpdate {
  id: string;
  schoolId: string;
  schoolName: string;
  website: string;
  currentOpenStatus: string;
  currentTransferTime: string;
  newOpenStatus: string | null;
  newTransferTime: string | null;
  extractedInfo: string; // raw text from website
  timestamp: number;
  status: 'pending' | 'approved' | 'rejected';
}
```

### 3.2 ActivityType Extension
```typescript
export type ActivityType = 'picked' | 'status_updated' | 'school_info_updated';
```

## 4. Components

### 4.1 Scraper Service (`src/lib/school-scraper.ts`)
- Uses Playwright to visit school websites
- Searches for admission links using smart text patterns
- Extracts transfer student information from page content
- Returns structured data with openStatus and transferTime
- Handles errors gracefully, marks as "需检查" on failure

**Smart Search Patterns:**
- **Menu links:** 入学, 申请, Admission, Apply, 插班, 收生, 入讀
- **Keywords on page:** 插班生, 转校, 中一申请, 入读, 入学申请, 入学资料
- **Date patterns:** 月份, 日期, deadline, 截止日期, 时间
- **Status indicators:** 开放, 接受, 报名, 已截止, 暂停, 暂未

### 4.2 Review Queue (stored in IndexedDB)
- Stores pending updates separately from main school data
- Preserves original values until user approves
- Supports bulk approve/reject operations

### 4.3 UI Components
- **SchoolUpdates Page** - Main review interface
- Shows list of pending updates with extracted information
- Displays diff between current and new values
- Approve/Reject buttons for each entry
- "Approve All" / "Reject All" bulk actions

## 5. User Flow

### 5.1 Scanning Phase
1. User navigates to "School Updates" page
2. Clicks "Start Scan" button
3. Agent loops through all schools:
   - Visit website → find admission link → extract info
   - If extraction fails → mark as "需检查"
   - Add to review queue (not saved to DB yet)
4. Progress indicator shows scanning status
5. Results displayed in review list

### 5.2 Review Phase
1. User sees pending updates in UI
2. Reviews extracted information for each school
3. Can expand to see full extracted content
4. Approves or rejects each change

### 5.3 Save Phase (on approval)
1. Update school in DB with new values
2. Add News item: "[School Name] transfer information has been updated"
3. Remove from pending queue
4. Dispatch refresh event to update UI

## 6. Error Handling

- **Website unreachable:** Mark as "需检查"
- **No admission link found:** Mark as "需检查"
- **No transfer info on page:** Mark as "需检查"
- **Timeout:** Skip and mark as "需检查"
- **All errors logged** with school name for manual review

## 7. News Integration

When a school update is approved, add activity:
```typescript
{
  activityType: 'school_info_updated',
  schoolName: schoolName,
  newStatus: newOpenStatus, // for display
  timestamp: Date.now()
}
```

News message format: "[School Name] transfer information has been updated"

## 8. Acceptance Criteria

1. ✓ Agent can scan all schools in database
2. ✓ Smart search finds admission links on school websites
3. ✓ Extracts transfer student information correctly
4. ✓ Updates marked as "需检查" on failure
5. ✓ Pending updates shown in review UI
6. ✓ User can approve/reject individual or all updates
7. ✓ Approved changes saved to database
8. ✓ News item added for each approved update
9. ✓ UI updates automatically after changes
