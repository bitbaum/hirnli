/**
 * Theme Classifier — keyword classification of register text, per organisation.
 *
 * The keywords are the organisation's own: each theme in its vocabulary
 * (`org_content['themes']`, authored in `org-context/<org>/themes.json`) lists
 * the words that assign it, and combinations of word groups that must all
 * appear. This module used to hold one organisation's keyword rules, so every
 * organisation's register was classified into that organisation's fields of
 * work. The rules moved into that organisation's vocabulary unchanged.
 *
 * The rest of this file (funder or operator, application method, foundation
 * type) reads the foundation, not the applicant, and is the same for everyone.
 *
 * Used by: scripts/{zhaw-ingest, bulk-enrich, zefix-ingest, org-screen,
 * pipeline-incremental, pipeline-graduate}.
 */

import type { ThemeVocabulary } from '../../src/lib/schemas/theme';

// ============================================================================
// THEMES — the organisation's own keywords
// ============================================================================

/**
 * Which words assigned a theme. A compound hit is reported as its matched words
 * joined with " + ", so every assignment can be checked by eye.
 */
// Shared with the app, which matches public programmes the same way.
export { themeHits, matchThemes } from '../../src/lib/domain/theme-match';
import { matchThemes } from '../../src/lib/domain/theme-match';

export function classifyThemes(
  purposeLower: string,
  nameLower: string,
  themes: ThemeVocabulary,
): string[] {
  return Object.keys(matchThemes(`${nameLower} ${purposeLower}`, themes));
}

// ============================================================================
// FUNDER / OPERATOR SCORING
// ============================================================================

const FUNDER_KW = [
  'fördert',
  'förderung',
  'unterstützt',
  'unterstützung',
  'beiträge',
  'zuwendungen',
  'zuschüsse',
  'finanzielle hilfe',
  'projektförderung',
  'stipend',
  'ausricht',
  'gewährt',
  'vergab',
  'vergibt',
  'zusprech',
  'finanziell',
  'gemeinnützig',
];

const OPERATOR_KW = [
  'betreibt',
  'führt',
  'unterhält',
  'verwaltet',
  'betrieb von',
  'heim',
  'klinik',
  'spital',
  'pflegeheim',
  'altersheim',
  'werkstatt',
  'wohnheim',
  'kinderheim',
  'tagesstätte',
  'krippe',
  'trägerin',
  'museum',
  'theater',
];

export function scoreFunderOperator(purpose: string): { funder: number; operator: number } {
  const p = purpose.toLowerCase();
  let funder = 0;
  let operator = 0;
  for (const kw of FUNDER_KW) {
    if (p.includes(kw)) funder++;
  }
  for (const kw of OPERATOR_KW) {
    if (p.includes(kw)) operator++;
  }
  return { funder, operator };
}

// ============================================================================
// SLUG GENERATION
// ============================================================================

export function toSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .substring(0, 60);
}

// ============================================================================
// APPLICATION METHOD DETECTION
// ============================================================================

export function detectApplicationMethod(
  purpose: string,
): 'online' | 'email' | 'invitation' | 'unknown' {
  const p = purpose.toLowerCase();
  if (
    p.includes('online') &&
    (p.includes('gesuch') || p.includes('antrag') || p.includes('bewerbung'))
  )
    return 'online';
  if (
    p.includes('auf einladung') ||
    p.includes('nur auf') ||
    p.includes('kein gesuch') ||
    p.includes('keine bewerbung')
  )
    return 'invitation';
  if (
    p.includes('schriftlich') ||
    p.includes('per mail') ||
    p.includes('per post') ||
    p.includes('per e-mail')
  )
    return 'email';
  return 'unknown';
}

// ============================================================================
// TYPE CLASSIFICATION (Robert Schmuki A/B/C/D)
// ============================================================================

export function classifyType(
  purpose: string,
  name: string,
  funderScore: number,
  operatorScore: number,
): 'A' | 'B' | 'C' | 'D' | 'network' {
  const p = purpose.toLowerCase();
  const n = name.toLowerCase();

  if (n.includes('ag') || n.includes('group') || n.includes('corporate') || n.includes('company'))
    return 'D';
  if (
    n.includes('verband') ||
    n.includes('verein') ||
    n.includes('netzwerk') ||
    n.includes('dachverband')
  )
    return 'network';

  if (
    funderScore >= 3 &&
    purpose.length > 200 &&
    (p.includes('förderrichtlinien') ||
      p.includes('programm') ||
      p.includes('bewerbungsverfahren') ||
      p.includes('ausschreibung') ||
      p.includes('gesuche'))
  )
    return 'A';

  if (
    funderScore >= 2 &&
    purpose.length > 100 &&
    (p.includes('famili') ||
      n.includes('famili') ||
      /\b[A-Z][a-z]+-[A-Z][a-z]+\b/.test(name) ||
      n.includes('-stiftung'))
  )
    return 'B';

  if (operatorScore >= 3) return 'network';
  return purpose.length > 200 && funderScore >= 2 ? 'B' : 'C';
}
