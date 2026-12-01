/** Presentation categories reuse the Wake research inventory, not inferred local participation. */
export const BUSINESS_CATEGORIES = {
  dining: { label: 'Food & dining', paths: ['M4 3v7a3 3 0 0 0 6 0V3M7 3v18M17 3c-3 3-3 8 0 9h3M20 3v18'] },
  retail: { label: 'Shopping', paths: ['M4 8h16l1 13H3L4 8Z','M8 8V6a4 4 0 0 1 8 0v2'] },
  recreation: { label: 'Activities & venues', paths: ['m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9L12 3Z'] },
  services: { label: 'Local services', paths: ['m5 8 2-5h10l2 5M3 8h18v10H3V8ZM5 18v3M19 18v3M6 12h2M16 12h2','M9 1v2M15 1v2'] },
  fundraising: { label: 'Other fundraising', paths: ['M12 21S2 15 2 8a5 5 0 0 1 10-1A5 5 0 0 1 22 8c0 7-10 13-10 13Z'] },
} as const;
export type BusinessCategory = keyof typeof BUSINESS_CATEGORIES;
