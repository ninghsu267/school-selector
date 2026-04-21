/**
 * Information extraction utilities for school transfer scraper
 */

import type { Page } from '@playwright/test';
import {
  TRANSFER_KEYWORDS,
  STATUS_KEYWORDS,
  ADMISSION_PATHS,
  DATE_PATTERNS,
  CHINESE_MONTHS
} from './keywords';
import type { ExtractedTransferInfo } from './types';

/**
 * Normalize a URL string
 */
export function normalizeUrl(website: string): string {
  if (!website) return '';
  let url = website.trim();
  if (!url.startsWith('http://') && !url.startsWith('https://')) {
    url = 'https://' + url;
  }
  return url;
}

/**
 * Find admission-related links on a page
 */
export async function findAdmissionLinks(page: Page, baseUrl: string): Promise<string[]> {
  const foundUrls: string[] = [];
  const baseOrigin = new URL(baseUrl).origin;

  // Search for links matching admission patterns
  for (const pattern of TRANSFER_KEYWORDS.linkPatterns) {
    try {
      const links = await page.locator(`a:has-text("${pattern}")`).all();

      for (const link of links) {
        const href = await link.getAttribute('href');
        if (href && !foundUrls.includes(href)) {
          // Convert relative URLs to absolute
          let absoluteUrl = href;
          if (href.startsWith('/')) {
            absoluteUrl = `${baseOrigin}${href}`;
          } else if (!href.startsWith('http')) {
            absoluteUrl = `${baseUrl}/${href}`;
          }

          // Only add if it looks like an admission-related URL
          if (!foundUrls.includes(absoluteUrl)) {
            foundUrls.push(absoluteUrl);
          }
        }
      }
    } catch {
      // Continue to next pattern
    }
  }

  return foundUrls;
}

/**
 * Try common admission URL paths
 */
export async function tryAdmissionPaths(page: Page, baseUrl: string): Promise<string | null> {
  const baseOrigin = new URL(baseUrl).origin;

  for (const path of ADMISSION_PATHS) {
    const testUrl = `${baseOrigin}${path}`;
    try {
      const response = await page.context().request.get(testUrl, { timeout: 5000 });
      if (response.ok()) {
        return testUrl;
      }
    } catch {
      // Continue to next path
    }
  }

  return null;
}

/**
 * Determine open status from text content
 */
export function determineOpenStatus(text: string): string {
  const lowerText = text.toLowerCase();

  // Check for closed indicators first (more specific)
  for (const indicator of STATUS_KEYWORDS.closed) {
    if (lowerText.includes(indicator.toLowerCase())) {
      return '已截止';
    }
  }

  // Check for pending indicators
  for (const indicator of STATUS_KEYWORDS.pending) {
    if (lowerText.includes(indicator.toLowerCase())) {
      return '暫未開放';
    }
  }

  // Check for open indicators
  for (const indicator of STATUS_KEYWORDS.open) {
    if (lowerText.includes(indicator.toLowerCase())) {
      return '已開放';
    }
  }

  return '需檢查';
}

/**
 * Extract transfer time/date information from text
 */
export function extractTransferTime(text: string): string {
  const foundDates: string[] = [];

  // Try to find full Chinese dates (2026年4月20日)
  const yearMonthMatches = text.matchAll(DATE_PATTERNS.yearMonth);
  for (const match of yearMonthMatches) {
    foundDates.push(match[0]);
  }

  // Try short Chinese dates (4月20日)
  const shortDateMatches = text.matchAll(DATE_PATTERNS.shortChineseDate);
  for (const match of shortDateMatches) {
    if (!foundDates.some(d => d.includes(match[0]))) {
      foundDates.push(match[0]);
    }
  }

  // Try month references
  const monthMatches = text.matchAll(DATE_PATTERNS.monthOnly);
  for (const match of monthMatches) {
    if (!foundDates.some(d => d.includes(match[0]))) {
      foundDates.push(match[0]);
    }
  }

  // Try numeric dates
  const numericMatches = text.matchAll(DATE_PATTERNS.numericDate);
  for (const match of numericMatches) {
    if (!foundDates.includes(match[0])) {
      foundDates.push(match[0]);
    }
  }

  if (foundDates.length > 0) {
    // Limit to 3 dates to avoid noise
    return foundDates.slice(0, 3).join(', ');
  }

  // Look for month name references
  for (const month of CHINESE_MONTHS) {
    if (text.includes(month)) {
      return `約${month}`;
    }
  }

  return '';
}

/**
 * Check if text contains transfer-related keywords
 */
export function containsTransferKeywords(text: string): boolean {
  const lowerText = text.toLowerCase();

  // Check primary keywords
  for (const keyword of TRANSFER_KEYWORDS.primary) {
    if (lowerText.includes(keyword.toLowerCase())) {
      return true;
    }
  }

  // Check secondary keywords
  for (const keyword of TRANSFER_KEYWORDS.secondary) {
    if (lowerText.includes(keyword.toLowerCase())) {
      return true;
    }
  }

  return false;
}

/**
 * Extract relevant text snippet from page content
 */
export function extractRelevantSnippet(text: string, maxLength: number = 500): string {
  // Find the first occurrence of a transfer keyword
  const lowerText = text.toLowerCase();
  let startIndex = 0;

  for (const keyword of [...TRANSFER_KEYWORDS.primary, ...TRANSFER_KEYWORDS.secondary]) {
    const index = lowerText.indexOf(keyword.toLowerCase());
    if (index !== -1 && (index < startIndex || startIndex === 0)) {
      startIndex = index;
    }
  }

  // Extract a window around the keyword
  const windowStart = Math.max(0, startIndex - 50);
  const windowEnd = Math.min(text.length, startIndex + maxLength);

  let snippet = text.slice(windowStart, windowEnd);

  // Clean up whitespace
  snippet = snippet.replace(/\s+/g, ' ').trim();

  return snippet;
}

/**
 * Main extraction function - extracts transfer info from a page
 */
export async function extractTransferInfo(
  page: Page,
  baseUrl: string
): Promise<ExtractedTransferInfo> {
  // Get page text content
  const bodyText = await page.textContent('body') || '';

  // Check if page contains transfer-related keywords
  if (!containsTransferKeywords(bodyText)) {
    return {
      openStatus: '需檢查',
      transferTime: '',
      details: '未找到插班相關信息',
      found: false
    };
  }

  // Extract information
  const openStatus = determineOpenStatus(bodyText);
  const transferTime = extractTransferTime(bodyText);
  const details = extractRelevantSnippet(bodyText);

  // Try to find the specific admission URL
  const admissionLinks = await findAdmissionLinks(page, baseUrl);
  const admissionUrl = admissionLinks[0];

  return {
    openStatus,
    transferTime,
    admissionUrl,
    details,
    found: true
  };
}
