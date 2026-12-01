/**
 * Where a link on an organisation's public pages leads, in both places the
 * pages are shown: the organisation's own host, and the preview in the
 * workspace.
 */

import { describe, it, expect } from 'vitest';
import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import {
  NON_SHOWCASE_SEGMENTS,
  isShowcasePath,
  resolveSiteHref,
  sitePreviewBase,
} from '../site-path-rule';

const preview = { base: '/o/beispiel/seite', workspaceSlug: 'beispiel' };

describe('resolveSiteHref', () => {
  it('leaves a showcase path alone on the organisation’s own host', () => {
    expect(resolveSiteHref('/finanzen')).toBe('/finanzen');
    expect(resolveSiteHref('/finanzen', { base: '' })).toBe('/finanzen');
    expect(resolveSiteHref('/', { base: '' })).toBe('/');
    expect(resolveSiteHref('/strategie#x', { base: '', workspaceSlug: null })).toBe('/strategie#x');
  });

  it('puts a showcase path inside the preview', () => {
    expect(resolveSiteHref('/finanzen', preview)).toBe('/o/beispiel/seite/finanzen');
    expect(resolveSiteHref('/wie-wir-arbeiten', preview)).toBe(
      '/o/beispiel/seite/wie-wir-arbeiten',
    );
  });

  it('keeps query and hash', () => {
    expect(resolveSiteHref('/strategie#x', preview)).toBe('/o/beispiel/seite/strategie#x');
    expect(resolveSiteHref('/finanzen?jahr=2024#tabelle', preview)).toBe(
      '/o/beispiel/seite/finanzen?jahr=2024#tabelle',
    );
  });

  it('maps the site’s root to the preview’s root, without a trailing slash', () => {
    expect(resolveSiteHref('/', preview)).toBe('/o/beispiel/seite');
    expect(resolveSiteHref('/#kontakt', preview)).toBe('/o/beispiel/seite#kontakt');
  });

  it('sends a tool path into the workspace when the organisation is known', () => {
    expect(resolveSiteHref('/fundraising/stiftungen', preview)).toBe(
      '/o/beispiel/fundraising/stiftungen',
    );
    expect(resolveSiteHref('/fundraising', preview)).toBe('/o/beispiel/fundraising');
    expect(resolveSiteHref('/fundraising/hub', { workspaceSlug: 'beispiel' })).toBe(
      '/o/beispiel/fundraising/hub',
    );
  });

  it('leaves a tool path as written when no organisation is known', () => {
    // Never a guess: the organisation's own host redirects it.
    expect(resolveSiteHref('/fundraising/stiftungen')).toBe('/fundraising/stiftungen');
    expect(resolveSiteHref('/fundraising/stiftungen', { base: '/o/beispiel/seite' })).toBe(
      '/fundraising/stiftungen',
    );
    // A page that merely starts with the same letters is not a tool path.
    expect(resolveSiteHref('/fundraising-bericht', preview)).toBe(
      '/o/beispiel/seite/fundraising-bericht',
    );
  });

  it('leaves everything that is not a page of the site unchanged', () => {
    for (const href of [
      'https://example.org/wirkung',
      'http://example.org',
      '//example.org/wirkung',
      '#anchor',
      'mailto:info@example.org',
      'tel:+41441234567',
      '/o/beispiel/fundraising',
      '/o/andere/seite/finanzen',
      '/api/health',
      '/plattform',
      '/plattform#preise',
      '/start',
      '/anmelden?next=%2Fo%2Fbeispiel',
      '/gesuch/share/abc',
      '/documents/jahresbericht.pdf',
      '/favicon.ico',
      'finanzen',
      '',
    ]) {
      expect(resolveSiteHref(href, preview), href).toBe(href);
    }
  });
});

describe('isShowcasePath', () => {
  it('knows the site’s pages from everything else', () => {
    expect(isShowcasePath('/')).toBe(true);
    expect(isShowcasePath('/wirkung')).toBe(true);
    expect(isShowcasePath('/plattform')).toBe(false);
    expect(isShowcasePath('/fundraising')).toBe(false);
    expect(isShowcasePath('https://example.org')).toBe(false);
  });

  it('counts every platform page as not part of an organisation’s site', () => {
    // A platform page added later must not be sent into the preview.
    const dir = 'src/app/(platform)';
    const pages = readdirSync(dir).filter((name) => statSync(join(dir, name)).isDirectory());
    expect(pages.length).toBeGreaterThan(5);
    for (const page of pages) {
      expect(NON_SHOWCASE_SEGMENTS, `add "${page}" to NON_SHOWCASE_SEGMENTS`).toContain(page);
    }
  });

  it('counts every folder of static files as not part of an organisation’s site', () => {
    const folders = readdirSync('public').filter((name) =>
      statSync(join('public', name)).isDirectory(),
    );
    for (const folder of folders) {
      expect(NON_SHOWCASE_SEGMENTS, `add "${folder}" to NON_SHOWCASE_SEGMENTS`).toContain(folder);
    }
  });
});

describe('sitePreviewBase', () => {
  it('is the preview’s root, and refuses to guess an organisation', () => {
    expect(sitePreviewBase('beispiel')).toBe('/o/beispiel/seite');
    expect(() => sitePreviewBase('')).toThrow();
  });
});
