/**
 * Bundled cards that must never be dealt, because the database retired them (D100). Tool, social and 18+ cards are
 * numbered by their place in the file, so the rows stay where they are and are left out here instead.
 * Curated cards (card-001...) are retired in supabase/seed/cards.sql: set the last value of the row to false.
 */
export const RETIRED_CARD_IDS: ReadonlySet<string> = new Set([
  'play-002', 'play-006', 'play-009', 'play-010', 'play-011', 'play-014', 'play-019', 'play-021',
  'play-025', 'play-026', 'play-027', 'play-028', 'play-029', 'play-030', 'play-031', 'play-033',
  'play-035', 'play-041', 'play-055', 'play-056', 'play-057', 'play-063', 'play-064', 'play-065',
  'play-079', 'adult-053', 'adult-096',
]);
