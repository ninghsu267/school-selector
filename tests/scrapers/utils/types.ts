/**
 * TypeScript interfaces for the school transfer scraper
 */

// Individual school scraping result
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

// Overall scraping report
export interface UpdateReport {
  timestamp: string;
  totalProcessed: number;
  updated: string[];
  noChange: string[];
  failed: string[];
  results: ScrapingResult[];
}

// School data structure (subset needed for scraping)
export interface SchoolForScraping {
  id: string;
  name: string;
  website: string;
  openStatus?: string;
  transferTime?: string;
}

// Extracted transfer information
export interface ExtractedTransferInfo {
  openStatus: string;
  transferTime: string;
  admissionUrl?: string;
  details?: string;
  found: boolean;
}

// News item for dashboard updates
export interface ScraperNewsItem {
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
