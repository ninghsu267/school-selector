/**
 * Search keywords for finding transfer student admission information
 * on Hong Kong school websites.
 */

// Chinese keywords (primary focus - Hong Kong schools use Traditional Chinese)
export const TRANSFER_KEYWORDS = {
  // Primary - most specific to transfer students
  primary: ['插班', '轉校', '插班生', '中一插班', '中二插班', '中三插班'],

  // Secondary - broader admission terms
  secondary: ['入學申請', '招生', '報名', '申請', '截止', '收生'],

  // Link text patterns to look for in navigation
  linkPatterns: ['入學', '招生', '申請', '插班生', '轉學', '收生', 'Admission'],

  // English fallback (some schools have English sites)
  english: ['Admission', 'Transfer', 'Application', 'Enrollment', 'Apply']
};

// Keywords indicating application status
export const STATUS_KEYWORDS = {
  open: [
    '已開放', '接受申請', '開放申請', '現正接受', '全年接受',
    '開放報名', '接受報名', '接受中', '開始接受'
  ],
  closed: [
    '已截止', '暫停', '已結束', '額滿', '不再接受',
    '截止報名', '已關閉'
  ],
  pending: [
    '暫未開放', '稍後公佈', '敬請留意', '即將開放',
    '尚未開放', '待公佈'
  ]
};

// Common admission URL paths to try
export const ADMISSION_PATHS = [
  '/admission',
  '/apply',
  '/入學',
  '/申請',
  '/招生',
  '/admission.html',
  '/apply.html',
  '/enrollment',
  '/admissions',
  '/入學申請',
  '/插班',
  '/插班生'
];

// Date patterns for extracting application periods
export const DATE_PATTERNS = {
  // Chinese date formats
  chineseDate: /(\d{4})年(\d{1,2})月(\d{1,2})日?/g,
  shortChineseDate: /(\d{1,2})月(\d{1,2})日?/g,
  monthOnly: /(\d{1,2})月/g,
  yearMonth: /(\d{4})年(\d{1,2})月/g,

  // Numeric formats
  numericDate: /(\d{4}[\/\-]\d{1,2}[\/\-]\d{1,2})/g,
  shortNumeric: /(\d{1,2}[\/\-]\d{1,2})/g,

  // Year pattern
  year: /(202[5-9])/g
};

// Month names in Chinese
export const CHINESE_MONTHS = [
  '一月', '二月', '三月', '四月', '五月', '六月',
  '七月', '八月', '九月', '十月', '十一月', '十二月',
  '1月', '2月', '3月', '4月', '5月', '6月',
  '7月', '8月', '9月', '10月', '11月', '12月'
];
